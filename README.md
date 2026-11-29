<!-- NOTE: README.md is generated from src/README.md -->

# @codemirror/lang-php [![NPM version](https://img.shields.io/npm/v/@codemirror/lang-php.svg)](https://www.npmjs.org/package/@codemirror/lang-php)

[ [**WEBSITE**](https://codemirror.net/) | [**ISSUES**](https://code.haverbeke.berlin/codemirror/dev/issues) | [**FORUM**](https://discuss.codemirror.net/) | [**CHANGELOG**](https://code.haverbeke.berlin/codemirror/lang-php/src/branch/main/CHANGELOG.md) ]

This package implements PHP language support for the
[CodeMirror](https://codemirror.net/) code editor.

The [project page](https://codemirror.net/) has more information, a
number of [examples](https://codemirror.net/examples/) and the
[documentation](https://codemirror.net/docs/).

This code is released under an
[MIT license](https://code.haverbeke.berlin/codemirror/lang-php/tree/main/LICENSE).

We aim to be an inclusive, welcoming community. To make that explicit,
we have a [code of
conduct](http://contributor-covenant.org/version/1/1/0/) that applies
to communication around the project.

## Exercism's fork

This is Exercism's fork of `@codemirror/lang-php`, published as
`@exercism/codemirror-lang-php`. Our changes live on the `exercism`
branch. The grammar comes from Exercism's fork of `@lezer/php`,
`@exercism/lezer-php`, which parses a few things that are errors in the official grammar (`function from()`, `foreach ($xs as &$x)` and mixed-case
`Class` and `Static`).

The fork adds completion to `php()`:

- keywords, types, and the built-in functions, classes and constants
  that are used most often in PHP solutions
- snippets for functions, methods, classes, loops, `if`, `switch`,
  `match` and `try`
- the names declared in the file: functions, classes, interfaces,
  traits, enums, constants and imported names, and the variables in
  scope at the cursor (parameters, locals, `foreach` and `catch`
  variables, closure `use` variables and `$this`)
- after `$this->`, the class's properties and methods, and after
  `self::`, `static::`, `parent::` or a class name, its static
  members, constants and enum cases

PHP variables belong to the whole function, so a function sees only its own variables, and none of the variables at the top level of the file. An arrow
function also sees the variables around it. Completion offers nothing inside strings and comments.

To use it, install it from npm:

```
npm install @exercism/codemirror-lang-php
```

To build and test it from a checkout, run `npm install` and then `npm test`. The install builds the package.

## Usage

```javascript
import {EditorView, basicSetup} from "codemirror"
import {php} from "@exercism/codemirror-lang-php"

const view = new EditorView({
  parent: document.body,
  doc: `<? echo "Hello world" ?>`,
  extensions: [basicSetup, php()]
})
```

## API Reference

<dl>
<dt id="user-content-php">
  <code><strong><a href="#user-content-php">php</a></strong>(<a id="user-content-php^config" href="#user-content-php^config">config</a>&#8288;?: <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object">Object</a> = {}) → <a href="https://codemirror.net/docs/ref#language.LanguageSupport">LanguageSupport</a></code></dt>

<dd><p>PHP language support.</p>
<dl><dt id="user-content-php^config">
  <code><strong><a href="#user-content-php^config">config</a></strong></code></dt>

<dd><dl><dt id="user-content-php^config.baselanguage">
  <code><strong><a href="#user-content-php^config.baselanguage">baseLanguage</a></strong>&#8288;?: <a href="https://codemirror.net/docs/ref#language.Language">Language</a></code></dt>

<dd><p>By default, the parser will treat content outside of <code>&lt;?</code> and
<code>?&gt;</code> markers as HTML. You can pass a different language here to
change that. Explicitly passing disables parsing of such content.</p>
</dd><dt id="user-content-php^config.plain">
  <code><strong><a href="#user-content-php^config.plain">plain</a></strong>&#8288;?: <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Boolean">boolean</a></code></dt>

<dd><p>By default, PHP parsing only starts at the first <code>&lt;?</code> marker.
When you set this to true, it starts immediately at the start of
the document.</p>
</dd></dl></dd></dl></dd>
<dt id="user-content-phplanguage">
  <code><strong><a href="#user-content-phplanguage">phpLanguage</a></strong>: <a href="https://codemirror.net/docs/ref#language.LRLanguage">LRLanguage</a></code></dt>

<dd><p>A language provider based on the <a href="https://code.haverbeke.berlin/lezer/php">Lezer PHP
parser</a>, extended with
highlighting and indentation information.</p>
</dd>
</dl>
