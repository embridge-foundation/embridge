# Embridge

CLI and parser for validating Embridge Markdown files.

The package validates Embridge Markdown and can convert between Markdown and the
parser JSON shape. It does not change the Embridge format version declared in a
document.

## Quick Start

Validate one or more files without installing the package first:

```sh
npx embridge validate file.md
```

Convert one file to the parser JSON result:

```sh
npx embridge to-json file.md
```

Convert parser JSON back to Embridge Markdown:

```sh
npx embridge from-json file.json
```

Install it as a development dependency:

```sh
npm install --save-dev embridge
npx embridge validate file.md
```

## Commands

```sh
embridge validate <file...>
embridge to-json <file.md>
embridge from-json <file.json>
embridge help
embridge --help
embridge --version
```

`validate` parses each file and prints diagnostics to stderr. It prints nothing
when parsing completes without diagnostics.

Exit codes:

- `0`: parsing completed without diagnostics
- `1`: parsing completed and one or more diagnostics were found
- `2`: command usage error, unreadable file, or unexpected runtime failure

Diagnostics include the file name, line number when available, severity, and
message:

```text
file.md:12: warning: Duplicate item id "abc123"
```

`to-json` prints the full parser result as pretty JSON. Parser diagnostics do
not make `to-json` fail because the JSON output is useful for diagnosis.

`from-json` reads the parser JSON shape and prints canonical Embridge Markdown.
This makes round-tripping demonstrable:

```sh
npx embridge to-json file.md > file.json
npx embridge from-json file.json > file.roundtrip.md
npx embridge validate file.roundtrip.md
```

## Library Usage

```js
const { parseEmbridge, stringifyEmbridge } = require("embridge");

const tree = parseEmbridge(markdown, { sourceName: "file.md" });
const roundtripMarkdown = stringifyEmbridge(tree);
```

The parser reads v0.3.0 and returns `documentMetadata`, `lists`, and `diagnostics`. Each item has `attachment: null` or an object with `kind`, `label`, `destination`, and `linkTitle`. Merged attachment fields appear in `item.fields`, and shorthand appears in `item.description`.

The writer emits attachment fields in a tail and keeps multiline descriptions below. For declared v0.2.x and earlier files it keeps attachment fields below the link. It reports an error for quotes that cannot round-trip. Parsing uses v0.3.0 quote rules even for older declarations. To migrate v0.2.2 doubled quotes, decode them using the old rules first.

## Format Documentation

The Embridge format specification lives in the main repository:

- https://github.com/embridge-foundation/embridge
- https://embridge.net

An agent skill for Claude Code, Codex, Cursor, and other AI agents is available
at https://www.skills.sh/embridge-foundation/embridge/embridge:

```sh
npx skills add embridge-foundation/embridge
```

This package currently ships the JavaScript reference parser and CLI from the
repository's `tools/reference-parser/` directory.
