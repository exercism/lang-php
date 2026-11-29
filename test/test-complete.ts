import {EditorState, Extension} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext, CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {phpLanguage, php, localCompletionSource} from "@exercism/codemirror-lang-php"
import ist from "ist"

function state(doc: string, extensions: Extension = phpLanguage) {
  let cur = doc.indexOf("|")
  doc = doc.slice(0, cur) + doc.slice(cur + 1)
  let s = EditorState.create({doc, selection: {anchor: cur}, extensions})
  // EditorState.create parses for at most 20ms and leaves the rest of
  // the parse to the background. On a busy machine the tree would stop
  // short of the cursor. Finish the parse, and apply an empty
  // transaction so that syntaxTree(state) returns the full tree.
  ensureSyntaxTree(s, doc.length, 5000)
  return {cur, state: s.update({}).state}
}

function labels(result: CompletionResult | null, filter?: (label: string) => boolean) {
  if (!result) return ""
  let found = result.options.map(o => o.label)
  return (filter ? found.filter(filter) : found).sort().join(" ")
}

const notSuperglobal = (l: string) => !/^\$(_|GLOBALS)/.test(l)

function get(doc: string, conf: {explicit?: boolean} = {}) {
  let {cur, state: st} = state(doc)
  let result = localCompletionSource(new CompletionContext(st, cur, !!conf.explicit)) as CompletionResult | null
  return labels(result, notSuperglobal)
}

function getExp(doc: string) {
  return get(doc, {explicit: true})
}

// Runs every completion source that php() registers, and returns the labels
// that match the word before the cursor.
function getAll(doc: string) {
  let {cur, state: st} = state(doc, php())
  let found: string[] = []
  for (let source of st.languageDataAt<CompletionSource>("autocomplete", cur)) {
    let result = source(new CompletionContext(st, cur, false)) as CompletionResult | null
    if (!result) continue
    let typed = st.sliceDoc(result.from, cur)
    for (let o of result.options) if (o.label.startsWith(typed)) found.push(o.label)
  }
  return found
}

describe("PHP local completion", () => {
  it("doesn't complete from nothing unless explicit", () =>
    ist(get("<?php\n$x = 1;\n|"), ""))

  it("completes top-level variables", () =>
    ist(getExp("<?php\n$x = 1;\n$y = [];\n|"), "$x $y"))

  it("completes variables while typing a $ name", () =>
    ist(get("<?php\n$total = 1;\n$count = 2;\n$t|"), "$count $total"))

  it("doesn't offer the name being typed", () =>
    ist(get("<?php\n$abc|"), ""))

  it("completes function names", () =>
    ist(get("<?php\nfunction accumulate(array $input) {}\nacc|"), "accumulate"))

  it("completes class, interface, trait and enum names", () =>
    ist(get("<?php\nclass A {}\ninterface B {}\ntrait C {}\nenum D {}\nx|"), "A B C D"))

  it("completes top-level constants and imported names", () =>
    ist(get("<?php\nuse Foo\\Bar;\nuse Foo\\Baz as Qux;\nconst LIMIT = 3;\nx|"), "Bar LIMIT Qux"))

  it("completes parameters and locals inside a function", () =>
    ist(get("<?php\nfunction f(int $a, ...$rest) {\n  $b = $a;\n  $|\n}"), "$a $b $rest"))

  it("keeps top-level variables out of functions", () =>
    ist(get("<?php\n$outer = 1;\nfunction f($a) {\n  $|\n}"), "$a"))

  it("keeps function variables out of the top level", () =>
    ist(get("<?php\nfunction f($a) {\n  $inner = 1;\n}\n$top = 2;\n$|"), "$top"))

  it("keeps sibling function variables apart", () =>
    ist(get("<?php\nfunction f($a) { $u = 1; }\nfunction g($b) {\n  $|\n}"), "$b"))

  it("completes foreach, catch and list variables", () =>
    ist(get("<?php\nfunction f($xs) {\n  foreach ($xs as $k => $v) {}\n  try {} catch (Exception $e) {}\n  [$p, $q] = $xs;\n  $|\n}"),
        "$e $k $p $q $v $xs"))

  it("completes closure parameters and use variables, not outer locals", () =>
    ist(get("<?php\nfunction f($a) {\n  $b = 1;\n  $c = 2;\n  return function ($x) use ($b) {\n    $|\n  };\n}"), "$b $x"))

  it("completes arrow function parameters and outer locals", () =>
    ist(get("<?php\nfunction f($a) {\n  $factor = 2;\n  return array_map(fn($n) => $n * $|, $a);\n}"), "$a $factor $n"))

  it("completes $this inside methods", () =>
    ist(get("<?php\nclass A {\n  public function f($a) {\n    $|\n  }\n}"), "$a $this"))

  it("doesn't complete $this inside static methods", () =>
    ist(get("<?php\nclass A {\n  public static function f($a) {\n    $|\n  }\n}"), "$a"))

  it("completes superglobals", () => {
    let {cur, state: st} = state("<?php\n$_G|")
    let result = localCompletionSource(new CompletionContext(st, cur, false)) as CompletionResult
    ist(result.options.some(o => o.label == "$_GET"))
  })

  it("completes properties and methods after $this->", () =>
    ist(get("<?php\nclass Clock {\n  private int $hours;\n  private static $count;\n  public function __construct(private int $minutes) {}\n  public function add(): Clock { return $this->| }\n}"),
        "__construct add hours minutes"))

  it("completes members while typing after $this->", () =>
    ist(get("<?php\nclass A {\n  public $name;\n  public function f() { return $this->na| }\n}"), "f name"))

  it("completes members from a parent class and traits in the file", () =>
    ist(get("<?php\ntrait T { public function fromTrait() {} }\nclass Base { protected $base; }\nclass A extends Base {\n  use T;\n  public function f() { $this->| }\n}"),
        "base f fromTrait"))

  it("doesn't complete members of other objects", () =>
    ist(get("<?php\nclass A { public $x; public function f($o) { $o->| } }"), ""))

  it("completes static members after self::", () =>
    ist(get("<?php\nclass A {\n  const MAX = 3;\n  private static $cache = [];\n  public $x;\n  public static function make() { self::| }\n}"),
        "$cache MAX class make"))

  it("completes enum cases after the enum's name", () =>
    ist(get("<?php\nenum Suit { case Hearts; case Spades; public function color() {} }\nSuit::|"),
        "Hearts Spades class color"))

  it("doesn't complete in strings or comments", () => {
    ist(getExp("<?php\n$x = 1;\n$s = 'a |';"), "")
    ist(getExp("<?php\n$x = 1;\n// a |"), "")
    ist(getExp("<?php\n$x = 1;\n/* a | */"), "")
  })

  it("completes variables inside string interpolation", () =>
    ist(get("<?php\n$name = 'Bob';\n$s = \"Hello, {$n|}\";"), "$name $s"))

  it("doesn't complete the name in a definition", () => {
    ist(get("<?php\nfunction fo|"), "")
    ist(get("<?php\nclass Fo|"), "")
    ist(get("<?php\nfunction f($a|) {}"), "")
  })
})

describe("PHP keyword and built-in completion", () => {
  it("completes keywords and snippets", () => {
    let found = getAll("<?php\nfore|")
    ist(found.filter(l => l == "foreach").length, 3)
  })

  it("completes built-in functions", () =>
    ist(getAll("<?php\n$x = str_rep|").includes("str_repeat")))

  it("completes built-in classes", () =>
    ist(getAll("<?php\nthrow new InvalidArg|").includes("InvalidArgumentException")))

  it("doesn't offer built-ins for $ names", () =>
    ist(getAll("<?php\n$str = 1;\n$st|").join(" "), "$str"))

  it("doesn't offer built-ins after ->", () =>
    ist(getAll("<?php\n$o->str|").length, 0))
})
