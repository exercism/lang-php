import {Completion, snippetCompletion as snip} from "@codemirror/autocomplete"

/// A collection of PHP-related [snippets](#autocomplete.snippet).
export const snippets: readonly Completion[] = [
  snip("function ${name}(${params}): ${type}\n{\n\t${}\n}", {
    label: "function",
    detail: "definition",
    type: "keyword"
  }),
  snip("fn(${params}) => ${}", {
    label: "fn",
    detail: "arrow function",
    type: "keyword"
  }),
  snip("public function ${name}(${params}): ${type}\n{\n\t${}\n}", {
    label: "function",
    detail: "public method",
    type: "keyword"
  }),
  snip("public function __construct(${params})\n{\n\t${}\n}", {
    label: "__construct",
    detail: "constructor",
    type: "keyword"
  }),
  snip("class ${name}\n{\n\t${}\n}", {
    label: "class",
    detail: "definition",
    type: "keyword"
  }),
  snip("interface ${name}\n{\n\t${}\n}", {
    label: "interface",
    detail: "definition",
    type: "keyword"
  }),
  snip("enum ${name}\n{\n\tcase ${};\n}", {
    label: "enum",
    detail: "definition",
    type: "keyword"
  }),
  snip("if (${}) {\n\t${}\n}", {
    label: "if",
    detail: "block",
    type: "keyword"
  }),
  snip("if (${}) {\n\t${}\n} else {\n\t${}\n}", {
    label: "if",
    detail: "/ else block",
    type: "keyword"
  }),
  snip("foreach (${array} as ${value}) {\n\t${}\n}", {
    label: "foreach",
    detail: "loop",
    type: "keyword"
  }),
  snip("foreach (${array} as ${key} => ${value}) {\n\t${}\n}", {
    label: "foreach",
    detail: "key => value loop",
    type: "keyword"
  }),
  snip("for (${$i} = 0; ${$i} < ${end}; ${$i}++) {\n\t${}\n}", {
    label: "for",
    detail: "loop",
    type: "keyword"
  }),
  snip("while (${}) {\n\t${}\n}", {
    label: "while",
    detail: "loop",
    type: "keyword"
  }),
  snip("switch (${}) {\n\tcase ${}:\n\t\t${}\n\t\tbreak;\n\tdefault:\n\t\t${}\n}", {
    label: "switch",
    detail: "statement",
    type: "keyword"
  }),
  snip("match (${}) {\n\t${} => ${},\n\tdefault => ${},\n}", {
    label: "match",
    detail: "expression",
    type: "keyword"
  }),
  snip("try {\n\t${}\n} catch (${Exception} ${$e}) {\n\t${}\n}", {
    label: "try",
    detail: "/ catch block",
    type: "keyword"
  }),
  snip("throw new ${InvalidArgumentException}(${});", {
    label: "throw",
    detail: "exception",
    type: "keyword"
  }),
  snip("declare(strict_types=1);", {
    label: "declare",
    detail: "strict types",
    type: "keyword"
  })
]
