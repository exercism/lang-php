import {NodeWeakMap, SyntaxNode, IterMode} from "@lezer/common"
import {Completion, CompletionContext, CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {syntaxTree} from "@codemirror/language"
import {EditorState} from "@codemirror/state"
import {superglobals} from "./builtins"

type Located = {label: string, type: string, from: number}

const word = /[\w\x80-￿]*/.source
const validFor = new RegExp(`^\\$?${word}$`)

// Nodes that start a new scope for variables. PHP variables belong to the
// whole function (or the whole file at the top level), so blocks don't count.
const FunctionScopes = new Set(["FunctionDefinition", "MethodDeclaration", "FunctionExpression"])

// Nodes that the variable collector doesn't enter, because their variables
// belong to another scope.
const SkipForVariables = new Set([
  "FunctionDefinition", "MethodDeclaration", "FunctionExpression", "ArrowFunction",
  "ClassDeclaration", "InterfaceDeclaration", "TraitDeclaration", "EnumDeclaration",
  "DeclarationList", "ClassMemberName"
])

const ClassLike = new Set([
  "ClassDeclaration", "InterfaceDeclaration", "TraitDeclaration", "EnumDeclaration"
])

// A `Name` directly inside one of these is the name being defined.
const DefinitionParents = new Set([
  "ClassDeclaration", "InterfaceDeclaration", "TraitDeclaration", "EnumDeclaration",
  "FunctionDefinition", "MethodDeclaration", "EnumCase", "VariableDeclarator",
  "NamespaceName", "LabelStatement", "GotoStatement", "NamedArgument"
])

const NoCompletion = new Set([
  "String", "HeredocString", "ShellExpression", "LineComment", "BlockComment", "Text",
  "EscapeSequence", "PhpOpen", "PhpClose"
])

const variableCache = new NodeWeakMap<readonly Located[]>()
const globalCache = new NodeWeakMap<readonly Completion[]>()

/// Describes what kind of name the cursor is on. `kind` is `"member"`
/// after `->`, `"static"` after `::`, `"variable"` for a word that
/// starts with `$`, and `"name"` for any other word.
export type PHPCompletionContext = {
  kind: "name" | "variable" | "member" | "static",
  from: number,
  node: SyntaxNode,
  /// For `"member"`, the object before `->`. For `"static"`, the class
  /// before `::`.
  target?: string
}

/// Works out what kind of name can go at the cursor. It returns null
/// inside strings and comments, in the names of definitions, and
/// where nothing has been typed (unless completion was started
/// explicitly).
export function phpCompletionContext(context: CompletionContext): PHPCompletionContext | null {
  let {state, pos} = context
  let node = syntaxTree(state).resolveInner(pos, -1)
  if (!inCode(node)) return null

  let line = state.doc.lineAt(pos)
  let before = state.sliceDoc(Math.max(line.from, pos - 300), pos)

  let member = new RegExp(`(\\$?${word})\\s*\\??->\\s*(${word})$`).exec(before)
  if (member) return {kind: "member", from: pos - member[2].length, node, target: member[1]}
  let scoped = new RegExp(`(${word})\\s*::\\s*(\\$?${word})$`).exec(before)
  if (scoped) return {kind: "static", from: pos - scoped[2].length, node, target: scoped[1]}

  if (/\b(function|class|interface|trait|enum|namespace|const|goto)\s+&?\s*\w*$/i.test(before)) return null
  if (/(^|[^\w$])(case)\s+\w*$/.test(before) && inEnumBody(node)) return null
  if (node.name == "Name" && node.parent && DefinitionParents.has(node.parent.name)) return null
  if (node.name == "VariableName" && node.parent && /Parameter$/.test(node.parent.name)) return null

  let typed = new RegExp(`\\$?${word}$`).exec(before)![0]
  if (/^\$?\d/.test(typed)) return null
  if (!typed && !context.explicit) return null
  return {kind: typed[0] == "$" ? "variable" : "name", from: pos - typed.length, node}
}

function inCode(node: SyntaxNode) {
  for (let cur: SyntaxNode | null = node; cur; cur = cur.parent) {
    if (cur.name == "Interpolation") return true
    if (cur.name == "VariableName" && cur.parent?.name == "String") return true
    if (NoCompletion.has(cur.name)) return false
  }
  return true
}

function inEnumBody(node: SyntaxNode) {
  for (let cur: SyntaxNode | null = node; cur; cur = cur.parent) {
    if (cur.name == "EnumBody") return true
    if (cur.name == "Block") return false
  }
  return false
}

function variablesIn(state: EditorState, scope: SyntaxNode): readonly Located[] {
  let cached = variableCache.get(scope)
  if (cached) return cached
  let found: Located[] = [], top = true
  scope.cursor(IterMode.IncludeAnonymous).iterate(node => {
    if (top) { top = false; return }
    if (SkipForVariables.has(node.name)) return false
    if (node.name == "VariableName")
      found.push({label: state.sliceDoc(node.from, node.to), type: "variable", from: node.from})
  })
  variableCache.set(scope, found)
  return found
}

function paramsOf(state: EditorState, fn: SyntaxNode): Located[] {
  let found: Located[] = []
  let params = fn.getChild("ParamList")
  if (params) for (let p = params.firstChild; p; p = p.nextSibling) {
    let name = p.getChild("VariableName")
    if (name) found.push({label: state.sliceDoc(name.from, name.to), type: "variable", from: name.from})
  }
  return found
}

function isStatic(node: SyntaxNode) {
  return node.getChild("static") != null
}

/// Collects the variables in scope at `node`: the parameters and
/// variables of the enclosing function (or of the top level of the
/// file), the parameters of any arrow functions around it, `$this`
/// inside methods, and the superglobals.
function variablesAt(state: EditorState, node: SyntaxNode): Completion[] {
  let found: Located[] = [], inMethod = false, closed = false
  for (let cur: SyntaxNode | null = node; cur; cur = cur.parent) {
    if (cur.name == "MethodDeclaration" && !isStatic(cur)) inMethod = true
    if (closed) continue
    if (cur.name == "ArrowFunction") {
      found = found.concat(paramsOf(state, cur))
    } else if (FunctionScopes.has(cur.name)) {
      found = found.concat(variablesIn(state, cur))
      closed = true
    } else if (!cur.parent) {
      found = found.concat(variablesIn(state, cur))
    }
  }
  let options: Completion[] = []
  if (inMethod) options.push({label: "$this", type: "variable"})
  for (let v of found) if (v.from != node.from || v.label != state.sliceDoc(node.from, node.to)) options.push(v)
  return options.concat(superglobals)
}

function nameOf(state: EditorState, node: SyntaxNode | null) {
  let name = node?.getChild("Name")
  return name ? state.sliceDoc(name.from, name.to) : null
}

/// Collects the functions, classes, interfaces, traits, enums and
/// constants declared anywhere in the file, and the names imported
/// with `use`.
function globalNames(state: EditorState, top: SyntaxNode): readonly Completion[] {
  let cached = globalCache.get(top)
  if (cached) return cached
  let found: Completion[] = []
  let add = (node: SyntaxNode | null, type: string) => {
    if (node) found.push({label: state.sliceDoc(node.from, node.to), type})
  }
  top.cursor().iterate(ref => {
    let node = ref.node
    switch (node.name) {
      case "ClassDeclaration": case "TraitDeclaration": add(node.getChild("Name"), "class"); break
      case "InterfaceDeclaration": add(node.getChild("Name"), "interface"); break
      case "EnumDeclaration": add(node.getChild("Name"), "enum"); break
      case "FunctionDefinition": add(node.getChild("Name"), "function"); break
      case "ConstDeclaration":
        if (node.parent?.name != "DeclarationList" && node.parent?.name != "EnumBody")
          for (let d of node.getChildren("VariableDeclarator")) add(d.getChild("Name"), "constant")
        return false
      case "NamespaceUseDeclaration":
        node.cursor().iterate(inner => {
          if (inner.name == "Name") {
            let name = inner.node.parent?.name == "QualifiedName" ? inner.node.parent : inner.node
            let after = name.nextSibling
            // In `use A\B as C`, only `C` is the imported name.
            if (!(after && after.name == "as")) add(inner.node, "class")
          }
        })
        return false
    }
  })
  globalCache.set(top, found)
  return found
}

function findClass(top: SyntaxNode, state: EditorState, name: string): SyntaxNode | null {
  let result: SyntaxNode | null = null
  top.cursor().iterate(ref => {
    if (result) return false
    if (ClassLike.has(ref.name) && nameOf(state, ref.node)?.toLowerCase() == name.toLowerCase()) {
      result = ref.node
      return false
    }
  })
  return result
}

function enclosingClass(node: SyntaxNode): SyntaxNode | null {
  for (let cur: SyntaxNode | null = node; cur; cur = cur.parent) {
    if (ClassLike.has(cur.name)) return cur
    if (cur.name == "NewExpression" && cur.getChild("DeclarationList")) return cur
  }
  return null
}

function parentClassName(state: EditorState, cls: SyntaxNode) {
  let base = cls.getChild("BaseClause")
  let name = base?.lastChild
  return name ? state.sliceDoc(name.from, name.to).replace(/^.*\\/, "") : null
}

/// Collects the members of a class, along with the ones it gets from
/// a parent class or traits declared in the same file. With
/// `scoped` set, it gives what can follow `::` (static properties
/// with their `$`, constants, enum cases and methods). Without it, it
/// gives what can follow `->` (properties without their `$`, and
/// methods).
function membersOf(state: EditorState, top: SyntaxNode, cls: SyntaxNode, scoped: boolean,
                   seen: SyntaxNode[] = []): Completion[] {
  if (seen.some(s => s.from == cls.from && s.to == cls.to)) return []
  seen.push(cls)
  let options: Completion[] = []
  let text = (n: SyntaxNode) => state.sliceDoc(n.from, n.to)
  let prop = (n: SyntaxNode) => ({label: scoped ? text(n) : text(n).slice(1), type: "property"})
  let body = cls.getChild("DeclarationList") || cls.getChild("EnumBody")
  if (!body) return options
  let inherit = (name: string | null) => {
    let other = name && findClass(top, state, name)
    if (other) options = options.concat(membersOf(state, top, other, scoped, seen))
  }
  for (let m = body.firstChild; m; m = m.nextSibling) {
    if (m.name == "MethodDeclaration") {
      let name = m.getChild("Name")
      if (!name) continue
      options.push({label: text(name), type: "method"})
      if (!scoped && text(name).toLowerCase() == "__construct")
        for (let p of m.getChild("ParamList")?.getChildren("PropertyParameter") || []) {
          let v = p.getChild("VariableName")
          if (v) options.push(prop(v))
        }
    } else if (m.name == "PropertyDeclaration") {
      if (isStatic(m) != scoped) continue
      for (let d of m.getChildren("VariableDeclarator")) {
        let v = d.getChild("VariableName")
        if (v) options.push(prop(v))
      }
    } else if (m.name == "ConstDeclaration" && scoped) {
      for (let d of m.getChildren("VariableDeclarator")) {
        let n = d.getChild("Name")
        if (n) options.push({label: text(n), type: "constant"})
      }
    } else if (m.name == "EnumCase" && scoped) {
      let n = m.getChild("Name")
      if (n) options.push({label: text(n), type: "enum"})
    } else if (m.name == "UseDeclaration") {
      m.cursor().iterate(inner => {
        if (inner.name == "UseList") return false
        if (inner.name == "Name") inherit(text(inner.node))
      })
    }
  }
  inherit(parentClassName(state, cls))
  if (scoped) options.push({label: "class", type: "keyword"})
  return options
}

function dedupe(options: readonly Completion[]): Completion[] {
  let seen = new Set<string>(), result: Completion[] = []
  for (let o of options) if (!seen.has(o.label)) { seen.add(o.label); result.push(o) }
  return result
}

/// Completion source that looks up names declared in the PHP file.
/// After `$this->`, it offers the class's methods and properties.
/// After `self::`, `static::`, `parent::` or the name of a class
/// declared in the file, it offers that class's static members. In
/// other places, it offers the variables in scope and the functions,
/// classes and constants declared in the file.
export const localCompletionSource: CompletionSource = context => {
  let cx = phpCompletionContext(context)
  if (!cx) return null
  let {state} = context
  let top = syntaxTree(state).topNode
  let options: readonly Completion[] = []
  if (cx.kind == "member") {
    let cls = cx.target == "$this" ? enclosingClass(cx.node) : null
    if (!cls) return null
    options = membersOf(state, top, cls, false)
  } else if (cx.kind == "static") {
    let target = cx.target!.toLowerCase(), cls: SyntaxNode | null = null
    if (target == "self" || target == "static") {
      cls = enclosingClass(cx.node)
    } else if (target == "parent") {
      let own = enclosingClass(cx.node), name = own && parentClassName(state, own)
      cls = name ? findClass(top, state, name) : null
    } else {
      cls = findClass(top, state, cx.target!)
    }
    if (!cls) return null
    options = membersOf(state, top, cls, true)
  } else if (cx.kind == "variable") {
    options = variablesAt(state, cx.node)
  } else {
    options = globalNames(state, top)
    if (cx.from == context.pos) options = options.concat(variablesAt(state, cx.node))
  }
  return {options: dedupe(options), from: cx.from, validFor} as CompletionResult
}

/// Wraps a completion source so that it only runs where a bare name
/// (one without a `$`, `->` or `::` before it) can go.
export function ifBareName(source: CompletionSource): CompletionSource {
  return context => {
    let cx = phpCompletionContext(context)
    return cx && cx.kind == "name" ? source(context) : null
  }
}
