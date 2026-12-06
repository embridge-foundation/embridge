# Specifications for Embridge: an open source item/task list format

- **Version:** 0.3.0  
- **Last Updated:** 2026-12-06  
- **Example output:** [embridge_output_demo_v0.3.0.md](embridge_output_demo_v0.3.0.md)  
- **Github:** https://github.com/embridge-foundation/embridge  
- **Project website:** https://embridge.net  
- **Author:** xpiu 
- **Licence:** MIT

---

## Table of contents

- [What is Embridge?](#what-is-embridge)
- [Project goals](#project-goals)
- [Bridge Philosophy](#bridge-philosophy)
- [Format architecture and design principles](#format-architecture-and-design-principles)
- [On conformance](#on-conformance)
- [Versioning](#versioning)
- [Syntax and File Structure](#syntax-and-file-structure)
  - [File Shape (Informative)](#file-shape-informative)
  - [Quick Reference (Informative)](#quick-reference-informative)
  - [Document Model (Informative)](#document-model-informative)
  - [Lexical Conventions](#lexical-conventions)
    - [Encoding and Line Endings](#encoding-and-line-endings)
    - [Line Roles](#line-roles)
  - [Item Lines](#item-lines)
  - [Nesting (Subitems/Subtasks)](#nesting-subitemssubtasks)
  - [Item Metadata (Optional Block)](#item-metadata-optional-block)
  - [Standard Fields (Non-exhaustive)](#standard-fields-non-exhaustive)
  - [Comments (Optional)](#comments-optional)
  - [Attachments](#attachments)
  - [List Sections (H1 Headings)](#list-sections-h1-headings)
  - [Document Metadata (HTML Comment)](#document-metadata-html-comment)
- [Parsing](#parsing)
  - [Bootstrap (mode selection)](#bootstrap-mode-selection)
  - [Reader (import / parse-only) — marker mode](#reader-import--parse-only--marker-mode)
  - [Blank-Lines Mode (optional syntax extension)](#blank-lines-mode-optional-syntax-extension)
    - [Reader (import / parse-only) — blank-lines mode](#reader-import--parse-only--blank-lines-mode)
  - [Tooling export/rewrite normalization (optional, recommended for round-trip-safe output)](#tooling-exportrewrite-normalization-optional-recommended-for-round-trip-safe-output)
  - [Regex Patterns](#regex-patterns)
- [Synchronisation](#synchronisation)
  - [App → Markdown (export logic from apps)](#app--markdown-export-logic-from-apps)
  - [Markdown → App (import logic into apps)](#markdown--app-import-logic-into-apps)
  - [Conflict Resolution](#conflict-resolution)
- [Examples](#examples)
  - [Minimal Basic Embridge File](#minimal-basic-embridge-file)
  - [Minimal Format Tag (Inline Metadata)](#minimal-format-tag-inline-metadata)
  - [Minimal Blank-Lines Mode File (Syntax Extension)](#minimal-blank-lines-mode-file-syntax-extension)
  - [Blank-Lines Mode with Mixed Markers](#blank-lines-mode-with-mixed-markers)
  - [Blank-Lines Mode with Section Preamble](#blank-lines-mode-with-section-preamble)
  - [Blank-Lines Mode with Comments](#blank-lines-mode-with-comments)
  - [Blank-Lines Mode with Checkboxes (No Markers)](#blank-lines-mode-with-checkboxes-no-markers)
  - [Blank-Lines Mode: Non-conformant Patterns (Warning Cases)](#blank-lines-mode-non-conformant-patterns-warning-cases)
  - [Minimal Numbered List](#minimal-numbered-list)
  - [Numbered List with Metadata](#numbered-list-with-metadata)
  - [Nested Numbered Items](#nested-numbered-items)
  - [Numbered Items with Comments](#numbered-items-with-comments)
  - [Minimal Round-Trip-Safe File](#minimal-round-trip-safe-file)
  - [Full-Featured File](#full-featured-file)
- [Rendering Compatibility (Appendix)](#rendering-compatibility-appendix)
  - [1. Marker-width nesting indentation (legacy 2-space files)](#1-marker-width-nesting-indentation-legacy-2-space-files)
  - [2. Metadata in list paragraphs](#2-metadata-in-list-paragraphs)
  - [3. `>` repurposed from blockquotes to comments](#3--repurposed-from-blockquotes-to-comments)
- [References](#references)
- [License](#license)

---

## What is Embridge?

Embridge is a markdown-based format for storing items, tasks and lists, designed to act as a **bridge** between human editors, AI agents, and application GUIs. It keeps lists readable and editable by hand while remaining consistently parseable by machines. The name is a blend of the words 'item' and 'bridge'.

---

## Project goals

- **Primary goal:** Offer an item and list text format that humans like to use (human-friendly first). Easy to learn, read and edit, with some editing flexibility.
- Be AI-friendly. Easy for AI to read, understand and edit.
- Provide guidance on usage in apps
- Stay merge- and diff-friendly for git workflows
- Remain tool- and vendor-agnostic (portable across editors/apps/forges)
- Preserve forward compatibility (ignore/preserve unknown fields)
- Use Markdown-inspired syntax (designed to degrade gracefully in Markdown renderers; see [Rendering Compatibility](#rendering-compatibility-appendix))

---

## Bridge Philosophy

This format exists to solve a fundamental tension in item/task management:

```
Strict formats        <────────────>        No format
(JSON, YAML)             THIS FORMAT            (prose)

Humans often think JSON/YAML is too complex to edit, but machines love it.
Machines struggle with interpretation of spontaneous human-written lists.
The Embridge format aims to find middle ground.
```

## Format architecture and design principles

1. **Developers won't fight it, AI can still parse it.**
   The format is loose enough for quick hand-editing, structured enough for reliable parsing.

2. **Structure without strictness.**
   The format defines structure (lists, indentation), not validation. Field values are interpreted liberally.

3. **At the item/task level, everything is optional.**
   A valid item/task can be a single line. Metadata is added only when needed. For reliable syncing and round-tripping, exporting/rewriting tools typically add stable IDs and document metadata, but Basic Embridge validity does not require them.

4. **The `.md` file is the source of truth for content.**
   Application databases store supplementary data (UI preferences, colors). The markdown file owns the items/tasks.

---

## On conformance

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

| Plain English | RFC term |
|---------------|----------|
| "You must do this" | **MUST** |
| "Don't ever do this" | **MUST NOT** |
| "We suggest doing this" | **SHOULD** |
| "Please avoid this unless you have a reason" | **SHOULD NOT** |
| "Totally fine either way" | **MAY** |

REQUIRED/SHALL, RECOMMENDED, OPTIONAL, and NOT RECOMMENDED are synonyms as defined in RFC 2119.

Embridge intentionally separates:

- **Validity (Basic Embridge):** the minimum required for a document to be considered valid Embridge and parseable as lists/items.
- **Tooling export/rewrite guidance:** recommendations and requirements for apps/parsers/AI agents when exporting, rewriting, or normalizing Embridge (especially for diff-friendly output and reliable round-trips).
- **Parser/import guidance:** recommendations and requirements for readers to be tolerant (accept common human variations, preserve unknown fields, avoid data loss).
- **Notes:** tips, rationale, and practical implementation advice.

When this spec says something is "required", it is either:

- required for **Basic Embridge validity**, or
- required for **round-trip-safe output** — output that tooling emits so files round-trip losslessly between tools (and therefore synchronize reliably), even though a human-authored file without it is still valid Basic Embridge.

Within round-trip-safe output, this spec still uses MUST / SHOULD / MAY (and RECOMMENDED / OPTIONAL) to distinguish what is strictly required from formatting that is merely recommended for more demanding consumers (e.g. parsers or agents with stricter needs).

**Parser conformance testing:** The `tests/` directory contains a conformance test suite of input files and expected parse trees. Each `.md` fixture in `tests/fixtures/` has a corresponding `.json` file in `tests/expected/` with the expected parsed output. The suite covers basic items, ordered markers, nesting, metadata, descriptions, comments, attachments, list sections, document metadata, blank-lines mode, and edge cases. See `tests/README.md` for the expected JSON schema and instructions.

---

## Versioning

Embridge files MAY declare a format version using the `format:` field in document metadata or an inline format tag. Files without a declared version are still valid Basic Embridge.

When present, the version number MUST use semantic versioning in the form `v{major}.{minor}.{patch}` (for example, `v0.3.0`):

- Patch versions, such as `v0.2.2`, contain editorial clarifications, typo fixes, examples, and narrow backwards-compatible reader-tolerance corrections that do not make previously valid files invalid.
- Minor versions may add features. Before v1.0, a minor release can also change how existing text is interpreted. In v0.3.0 this affects attachment detection and literal double quotes in metadata and list titles.
- Major versions, such as `v1.0.0`, may introduce breaking changes.

Parsers MAY parse files without a declared version using their current supported Embridge version. For versioned files, parsers SHOULD attempt best-effort parsing and warn on newer minor versions, and SHOULD reject newer major versions with a clear diagnostic unless explicitly configured for best-effort import.

A declared version identifies the rules the file was written for. Applications can use those rules when they support them. Before applying newer rules that may change the meaning of an older file, applications should explain the version difference and offer the user a choice to upgrade or leave the file unopened. An upgrade should convert affected syntax before changing the version declaration. If a safe conversion is unavailable, the application can leave the file as it is and explain what needs review.

---

## Syntax and File Structure

### File Shape (Informative)

This example shows the typical layout of an Embridge document:

```markdown
# {List Title}
- [ ] {Item/Task title}
{optional item metadata (see below)}

- {Item/Task without checkbox}
{optional item metadata}

# {Another List Title}
- [x] {Completed item/task}
{optional item metadata}

<!--
title: {Title of document content}
sync: {ISO 8601 timestamp}
uuid: {document identifier, UUIDv7 recommended}
format: Embridge v0.3.0, github.com/embridge-foundation/embridge
-->
```

For minimal format identification, a single-line **inline format tag** may be used instead of (or alongside) the full metadata block:

```markdown
- {Item/Task}

<!-- format: Embridge v0.3.0 -->
```

A shorter form without the `format:` key is also valid (case-insensitive):

```markdown
<!-- embridge v0.3.0 -->
```

Notes:
- Item metadata does not require indentation; parsers associate it with the item/task directly above.
- Descriptions use the `description:` field or the shorthand `"..."` when the first non-whitespace character on the metadata line is `"`.

The subsections below define the full validity, canonical output guidance, and reader tolerance rules for each element.

### Quick Reference (Informative)

- **Lists:** H1 headings (`# `) define list sections (optional).
- **Items:** Markdown list items using either `- ` or `{number}. ` markers (a space after the marker is required).
- **Completion:** An optional checkbox follows the marker: `[ ]` (incomplete) or `[x]` / `[X]` (complete). Items without checkboxes are valid and have an "unknown" completion state (`completed: null`).
- **Item metadata (optional):** One logical metadata block may appear immediately after an item/subitem. It contains one or more consecutive metadata-like lines merged as one block:
  - metadata field lines of comma-separated `key: value` pairs, and/or
  - quoted description shorthand (`"..."`), which MAY span multiple lines until the closing `"`.
  One comma-separated metadata line is the canonical writer form; preserved multiline metadata is valid but non-canonical.
- **Attachments (optional):** A link or image can carry fields on its item line, for example `- [Manual](manual.pdf) type: file`.
- **Comments (optional):** Lines starting with `>` attach to the item/subitem above and MAY be threaded via `>>`, `>>>`, etc.
- **Section metadata (optional, discouraged):** A section metadata block of field lines and/or quoted description shorthand MAY follow a list heading, before the first item; tooling SHOULD instead store canonical list-level data in document metadata.
- **Document metadata (optional):** An HTML comment stores document-level fields for round-trip-safe output. Tooling SHOULD write it at the end of the file; parsers SHOULD also accept it at the top for reader tolerance.
  - A single-line **inline format tag** (`<!-- format: Embridge v0.3.0 -->` or shorter `<!-- embridge v0.3.0 -->`) may be used instead for minimal format identification.
  - Document metadata keys and the format identifier are parsed case-insensitively.

### Document Model (Informative)

Conceptually, an Embridge document is:

- **Document**
  - **Lists** (optional; derived from `# {List Title}` headings)
    - **Items/Tasks** (a tree; nesting is based on marker indentation)
      - **title** (item text; for an attachment, the link or image with its tail and any metadata-bearing tooltip removed)
      - **completed** (`true` / `false` / `null`)
      - **fields** (optional; `key: value` pairs from the item metadata)
      - **description** (optional; explicit `description:` field or shorthand `"..."`)
      - **comments** (optional; `>` lines)
      - **attachment** (in parser JSON, `null` or an object with `kind` (`link` or `image`), `label`, `destination`, and `linkTitle` (ordinary tooltip or `null`))

### Lexical Conventions

#### Encoding and Line Endings

Embridge files MUST be encoded as UTF-8. A byte-order mark (BOM) is optional; parsers MUST ignore a leading BOM if present.

Parsers MUST accept LF (`\n`), CRLF (`\r\n`), and CR (`\r`) line endings and normalize them to LF internally. Writers SHOULD use LF line endings. No maximum line length is imposed.

#### Line Roles

The role of a line is determined by its first non-whitespace characters, except that H1 list headings are recognized only at column 0:

- `# ` at column 0 → list heading (section)
- `- ` or `{number}. ` (optionally preceded by indentation spaces) → item/subitem line
- `>` (optionally preceded by spaces) → comment line (belongs to the item/subitem above; detected before metadata parsing)
- Otherwise, a non-empty line immediately following a list heading is interpreted as section metadata (if it matches section metadata/description rules and appears before the first item/comment, with no intervening blank line); it belongs to the list/section above (see "List Sections").
- Otherwise, a non-empty line immediately following an item line is interpreted as that item's metadata (if it matches metadata/description rules); free-form text is non-conformant (see "Item metadata").

**Indentation (marker only):** hierarchy is determined solely by the indentation spaces before the marker — a child has more leading spaces than its parent, and its parent is the nearest earlier item with fewer leading spaces. Metadata indentation does not affect ownership.

Canonical indentation under nested `- ` parents (marker width 2):

| Spaces before marker | Meaning |
|----------------------|---------|
| 0 | Top-level item/task |
| 2 | Subitem/Subtask (level 1) |
| 4 | Sub-subitem/subtask (level 2) |
| 6 | Level 3, etc. |

**Validity (Basic Embridge):**
- A child item's leading spaces MUST be strictly greater than its parent's leading spaces.

**Tooling export/rewrite guidance:**
- Writers MUST indent each child to its parent's content column — i.e., parent's leading spaces plus the parent's marker width. So `- ` parents → child indented +2 spaces, `1. ` → +3, `10. ` → +4. This matches CommonMark and keeps Embridge output renderable in standard Markdown viewers.

**Parser/import guidance:**
- Parsers MUST accept any indent strictly greater than the parent's as a valid child indent, regardless of the exact width. This preserves backwards compatibility with files written under earlier rules (which used a flat 2-space increment under every parent).
- Because ordered markers have variable width, parsers MUST NOT derive semantic nesting depth by dividing spaces by 2. They should compare leading-space columns directly and attach each item to the nearest earlier item with fewer leading spaces.

### Item Lines

An item/task is a Markdown list item: **marker** → **optional checkbox** → **title**.

**Syntax (examples):**

**Bullet marker forms:**
```markdown
- [ ] Item/Task with unchecked checkbox
- [x] Item/Task with checked checkbox (lowercase)
- [X] Item/Task with checked checkbox (uppercase)
- Item/Task without checkbox
```

**Ordered marker forms:**
```markdown
1. [ ] Item/Task with unchecked checkbox
2. [x] Item/Task with checked checkbox
3. Item/Task without checkbox
```

**Validity (Basic Embridge):**
- An item/task line MUST start with either:
  - `- ` (bullet marker followed by a single space), OR
  - `{number}. ` where `{number}` is either `0` or a base-10 integer without leading zeros (ordered marker followed by a single space)
- A space MUST follow the marker — `1.Item` and `-Item` are invalid
- Both markers MAY be preceded by indentation spaces for subitems
- The checkbox, if present, MUST follow the marker with the same syntax: `- [ ]` or `1. [ ]`
- The remainder of the line (after checkbox, if present) is the item/task title

**Ordered marker constraints:**
- This specification intentionally excludes `1)` markers to keep the format minimal.
- Ordered marker numbers are **purely decorative** — item order is determined solely by position in the file, not by numeric value. Numbers carry no semantic meaning for ordering purposes.
- Parsers MUST ignore numeric values for ordering purposes (numbers do not need to be sequential or start at 1).
- Tooling MUST NOT emit leading zeros in ordered markers (e.g., write `1.` not `01.`).

**Ordered marker digit count (interoperability guidance):**
- Tooling SHOULD emit ordered markers with 1–9 digits (e.g. `1. ` … `999999999. `) to maximize compatibility with common Markdown renderers.
- Parsers MAY accept more than 9 digits, but tooling that rewrites files SHOULD avoid emitting >9-digit ordered markers unless explicitly requested.

**Canonical output (tooling export/rewrite guidance):**
- Tooling SHOULD emit checkboxes for interoperability and consistent rendering.
- Tooling SHOULD prefer `- [ ]` or `1. [ ]` for incomplete and `- [x]` or `1. [x]` for complete (readers still accept uppercase `X`).
- Tooling SHOULD preserve the original marker style when rewriting items (if an item was authored with `1.`, export as `1.`, not `-`).

**Reader tolerance (parser/import guidance):**
- Parsers SHOULD accept items without checkboxes and treat their completion state as "unknown" (`completed: null`) until an app assigns a default.

**Completion mapping:**

| Item form | `completed` |
|----------|-------------|
| `- [ ] ...` or `1. [ ] ...` | `false` |
| `- [x] ...`, `- [X] ...`, `1. [x] ...`, or `1. [X] ...` | `true` |
| `- ...` or `1. ...` (no checkbox) | `null` |

**Checkbox behavior:**
- **For humans:** Checkboxes are optional. You can write `- Buy milk` or `1. Buy milk` without a checkbox — it's valid and convenient for quick entry.
- **For parsers/apps:** When writing items back to the file, parsers SHOULD add checkboxes (`[ ]` or `[x]`) to non-attachment items and subitems that don't have them. This normalizes the format for consistent rendering and interoperability.
- Items without checkboxes are treated as `completed: null` (unchecked by default when a parser adds the checkbox).

### Nesting (Subitems/Subtasks)

Items/Tasks can contain nested subitems/subtasks. **Hierarchy is determined solely by the indentation of the marker (bullet or ordered).**

```markdown
- [ ] Parent item/task
prio: high, id: a1b2c3d
  - [ ] Subitem/Subtask one
  status: todo, id: d4e5f6a
  - Subitem/Subtask two (no checkbox)
  "Subitems/Subtasks can omit things like checkboxes and id"
    - [ ] Sub-subitem/subtask
    id: nested12
```

Ordered subitems follow the same rule, but children indent to the parent's content column (3 spaces under a single-digit `1. ` parent, 4 under a `10. ` parent):

```markdown
1. [ ] Parent item
prio: high, id: a1b2c3d
   1. [ ] Subitem one
   id: d4e5f6a
   2. [ ] Subitem two
   id: g7h8i9b
      1. [ ] Sub-subitem
      id: j0k1l2c
```

**Mixed styles (guidance, not enforced):**
- Within the same section and indentation level, authors SHOULD prefer a consistent marker style for readability.
- Parent and children MAY use different styles (valid but not recommended).

**Parsing rules (nesting):**
- A new marker line is a child of the nearest earlier item whose leading-space count is strictly less than its own.
- Writers MUST indent each child by the parent's marker width (`- ` → +2, `1. ` → +3, `10. ` → +4); parsers MUST accept any deeper indent for backwards compatibility with legacy 2-space-everywhere files.
- Subitems/Subtasks follow the same syntax as items/tasks (optional checkbox, optional metadata).
- Nesting depth is unlimited, but 2 levels is typical.

### Item Metadata (Optional Block)

An item/task MAY be followed by an **item metadata block**. If present, it belongs to the item/task directly above it. **Metadata does not require indentation** — indentation is purely for visual preference.

Metadata for a subitem does NOT need to match the subitem's indentation:

```markdown
- [ ] Parent item
  - [ ] Subitem
status: todo, id: def456a      ← no indentation needed, still belongs to subitem above
```

An item metadata block is one logical block made from consecutive metadata-like lines immediately after an item/subitem. A metadata-like line is:

- a metadata field line of comma-separated `key: value` pairs, optionally beginning with description shorthand (`"..."`), OR
- a quoted description shorthand that spans multiple lines until a closing `"`, optionally followed by additional `key: value` pairs after the closing quote, OR
- a continuation line inside an open multiline quoted description.

Line breaks between accepted metadata-like lines act as field separators. A trailing comma at the end of each line is not required.

```markdown
- [ ] Example item/task
status: todo, prio: high, tags: "backend, api", due: 2025-01-15, id: a1b2c3d
```

The same metadata may also be read from consecutive metadata lines:

```markdown
- [ ] Example item/task
status: todo
prio: high, tags: "backend, api"
due: 2025-01-15, id: a1b2c3d
```

Indented metadata is also valid (for visual preference):

```markdown
- [ ] Example item/task
  status: todo, prio: high, tags: "backend, api", due: 2025-01-15, id: a1b2c3d
```

Ordered markers work the same way:

```markdown
1. [ ] Example item/task
status: todo, prio: high, tags: "backend, api", due: 2025-01-15, id: a1b2c3d
```

**Validity (Basic Embridge):**
- Item metadata is OPTIONAL. Items/tasks MAY appear without any metadata block.
- A metadata line (when present) is a comma-separated list of field pairs: `key: value, key: value`.
- Keys SHOULD be written in lowercase and MAY contain lowercase letters, digits, and hyphens (`[a-z][a-z0-9-]*`). Capitalization MAY be used (e.g., `Prio: high` and `prio: high` are both valid). Hyphens enable natural multi-word keys like `due-date` or `start-time`.
- A line in item metadata position is recognized as item metadata when it is a valid metadata field line (`key: value`, comma-separated when multiple fields appear). Keys do not need to be standard or declared via `fields:`.
- Parsers, agents, bots, and apps SHOULD preserve unknown or unsupported item fields and values for forward compatibility. This allows humans and tools to invent useful keys as needs arise.
- Caution: colon-shaped prose in item metadata position is captured as metadata (for example, `remember: call the client` becomes a `remember` field). To write prose instead, use description shorthand (`"..."`) or a comment line (`>`).
- Space after colon is optional: `key: value` and `key:value` are both valid.
- Since commas separate field pairs, any value containing a comma MUST be quoted with `"` so it stays a single value.
- Trailing comma is allowed but not required: `prio: high, due: 2025-01-15,` (valid).
- Metadata indentation is optional — parsers accept both indented and non-indented.
- Each item/task gets at most **one logical** metadata block. Parsers SHOULD accept consecutive metadata-like lines after an item/subitem and merge them into that one logical block until a boundary line is reached.
- Outside an open multiline description, boundary lines include list headings, item markers, comment markers, blank lines, document metadata boundary comments, and non-metadata free-form lines. Once `inside_quote = true`, lines remain description content until the closing delimiter; boundary priority resumes after the description closes. Item markers and list headings MUST be recognized before metadata continuation. Comment markers close item/subitem metadata eligibility.
- A line whose first non-whitespace character is `"` and has no closing `"` opens a multiline description; continuation lines remain part of that description until the close. A bare `"` is therefore an open quote, not a field.
- Repeated scalar fields are valid input. Parsers SHOULD use last-wins behavior and SHOULD emit a diagnostic when possible. This applies to repeated fields on one metadata line and repeated fields across accepted metadata lines.
- The `id` field, when present, identifies one item/task. Duplicate `id` values do not make Basic Embridge unparseable, but parsers SHOULD diagnose them and tooling producing round-trip-safe output MUST resolve them before using IDs for matching.

**Canonical output (tooling export/rewrite guidance):**
- Tooling SHOULD emit keys in lowercase (e.g., `prio: high`, not `Prio: high`).
- Tooling SHOULD use `key: value` (with a single space after `:`) for readability.
- Tooling SHOULD NOT output a space before the colon (`key : value`).
- Tooling SHOULD quote values that contain commas, leading/trailing spaces, or `"` characters.
- Except for [attachment tails](#attachments), tooling SHOULD emit metadata fields on one canonical line directly below the owning item/subitem, with fields separated by commas.
- Tooling MAY preserve multiline metadata layout during lossless round-trips.
- Tooling SHOULD NOT newly emit multiline metadata unless preserving source layout or improving readability for a user-facing reason.
- A normalize operation SHOULD collapse multiline metadata to the canonical one-line form and SHOULD be idempotent: normalizing already-canonical output produces identical bytes.
- Tooling MUST NOT emit duplicate item `id` values in round-trip-safe output. If multiple imported items share an `id`, tooling SHOULD keep the first occurrence and assign fresh IDs to later duplicates, with a warning or import log entry.
- Tooling SHOULD NOT use shared `id` values to express groups, batches, projects, or AI-generated bundles. Use a parent item/subitems, list sections, or a separate metadata field such as `group`, `batch`, or `project` instead.

**Reader tolerance (parser/import guidance):**
- Parsers SHOULD be tolerant about whitespace and MAY accept `key : value` (treat as non-canonical and warn if possible).
- Parsers SHOULD trim surrounding whitespace from unquoted values.
- Parsers SHOULD accept `key: value`, `key:value`, and non-canonical `key : value` on every metadata line. Canonical output writes field names in lowercase and uses `key: value` with no space before the colon and exactly one space after it.
- A metadata key begins with an ASCII letter and continues with ASCII letters, digits, or hyphens. An empty key such as `: value` is not metadata-like and closes the block.
- Parsers SHOULD NOT emit a warning for accepted multiline metadata in permissive parse mode. Linters or normalize commands MAY warn with a message such as `non-canonical multiline metadata`.

**Quoting note — values with commas:**

Since commas separate field pairs, any value containing a comma MUST be quoted. Parsers importing/exporting Embridge data MUST handle this:

| Example | Valid? | Reason |
|---------|--------|--------|
| `tags: apples, created: 2025-01-15` | ✓ | Single tag, no ambiguity |
| `tags: apples, oranges, created: 2025-01-15` | ✗ | Parser sees `oranges` as a key |
| `tags: "apples, oranges", created: 2025-01-15` | ✓ | Quoted value, comma is protected |

Parsers SHOULD automatically quote values containing commas when writing, and MUST handle quoted values when reading.

#### Quoted values

In section, item and attachment metadata, write each literal double quote once, in pairs. A quoted value opens with `"` after a field’s colon and optional whitespace, or at the start of description shorthand. It closes at the first `"` with an even number of intervening double quotes since the opening delimiter, followed by either the end of the line or a comma and then a field key (`key:`) or end of line. Ignore whitespace around the separator. Keep the enclosed text literally, including newlines in description shorthand. For example, `caption: "The "front" view", cover: true` gives the caption `The "front" view`.

Readers SHOULD diagnose a quote in an unquoted value or a quoted value without a valid close. In a block, readers MAY recover an unpaired quote by accepting the first closing position regardless of parity. An invalid attachment tail follows the whole-title rule below.

Writers MUST emit only values that read back exactly. An odd number of literal quotes, or a quote opening an inner pair at a closing position, can prevent this. Writers may report the problem or substitute typographic characters with notice to the author. A double prime in `24″ monitor` is ordinary text.

**Compatibility.** v0.2.2 used doubled quotes as an escape. Under v0.3.0, `"She said ""hi"""` contains two quotes on each side of `hi`. Convert legacy escaping using the original version’s rules before declaring a migration.

**Descriptions (as metadata):**

Descriptions use the `description:` field (or its aliases `desc:` / `descr:`) with a quoted value:

```markdown
- [ ] Complex item/task
description: "This explains the item/task in detail", prio: high, due: 2025-01-15, id: a1b2c3d
```

**Description shorthand syntax:** A quoted string at the start of a metadata line is treated as an implicit `description:` value:

```markdown
- [ ] Complex item/task
"This explains the item/task in detail", prio: high, due: 2025-01-15, id: a1b2c3d
```

Both forms are equivalent. The shorthand can also stand alone:

```markdown
- [ ] Simple item with just a description
"More details about this item"
```

**Shorthand rules:**
- Applies only when `"` is the first non-whitespace character on the metadata line.
- Shorthand sets the item description. Only explicitly named keys enter its fields.
- Can be followed by other fields after a comma: `"My description", prio: high, id: abc123d`.
- If both shorthand and explicit `description:` / `desc:` / `descr:` appear for one item/subitem, the file remains valid input. Parsers SHOULD use last-wins behavior and SHOULD emit a diagnostic when possible. Strict-validation tooling MAY treat this as an error.
- When exporting, tooling SHOULD prefer the shorthand form for brevity (explicit `description:` / `desc:` / `descr:` are also valid).

**Multiline descriptions:** The shorthand syntax supports descriptions spanning multiple lines. The description starts with `"` on the first metadata line and continues until the closing `"` is found:

```markdown
- [ ] Complex item/task
"This is a longer description
that spans multiple lines.
It can include detailed notes.", prio: high, id: a1b2c3d
```

**Multiline rules:**
- The opening `"` MUST be the first non-whitespace character on the metadata line (same as single-line shorthand).
- All lines until the closing `"` are part of the description value.
- Newlines are preserved literally in the parsed description.
- Count interior quotes across lines using [Quoted values](#quoted-values).
- Other metadata fields follow after the closing `"` and a comma (on the same line as the closing quote).
- Parsers track "inside open quote" state across lines until the closing `"` is found.

Consecutive metadata lines may continue after a multiline description closes:

```markdown
- [ ] Complex item/task
"First line.
Second line.", ref: A
prio: high
```

Expected parse:

- `description`: `First line.\nSecond line.`
- `ref`: `A`
- `prio`: `high`

```markdown
- [ ] Item with multiline description and metadata
"First line of description.
Second line with more detail.
Third line wrapping up.", status: todo, prio: high, id: x1y2z3e
```

**Important (Validity):** Free-form text immediately after an item/task is **non-conformant** Embridge. The first non-empty line after an item/task MUST be either:

- a valid metadata line (`key: value, key: value`), OR
- a description shorthand (`"..."`, single-line or multiline), OR
- a comment line (`>`), OR
- another item line (marker) / list heading.

**Canonical output guidance:** If you want to attach human notes, convert them into either:
- a description (`"..."` shorthand, including multiline), or
- a metadata field (optionally declared via `fields:` in document metadata for tooling UX).

**Reader tolerance guidance:** Readers MAY choose to treat non-conformant free-form lines as a best-effort description during import (to avoid data loss), but tooling SHOULD NOT emit that form.

Because Embridge accepts consecutive metadata-like lines, colon-shaped prose in metadata position is captured for as long as each line remains metadata-like:

```markdown
- [ ] Call the client
remember: call in the morning
also: bring the report
```

Expected parse:

- `remember`: `call in the morning`
- `also`: `bring the report`

A single non-metadata line closes the metadata block. Free-form prose remains non-conformant in marker mode and SHOULD NOT be treated as valid metadata continuation:

```markdown
- [ ] Call the client
They prefer mornings            ← NOT VALID (free-form text, not key: value)

- [ ] Call the client
Remember: call the client      ← VALID (custom field)

- [ ] Call the client
descr: they prefer mornings    ← VALID (descr is a standard field)

- [ ] Call the client
note: they prefer mornings     ← VALID (custom field; declaring via fields:
                                  is optional but useful for tooling)

- [ ] Call the client
"they prefer mornings"         ← VALID (description shorthand)
```

### Standard Fields (Non-exhaustive)

The fields listed here (and their aliases) are standard keys with defined semantics. Parsers MUST recognize these keys (case-insensitively). Custom keys MAY be declared via `fields:` in the document metadata block to advertise additional item metadata keys for tooling UX, but declaration is not required for preservation. Once a line is recognized as metadata, all `key: value` pairs on it are parsed and preserved, including unknown or undeclared keys.

| Field | Aliases | Description | Example Values |
|-------|---------|-------------|----------------|
| `description` | `desc`, `descr` | Short description | `"Fix the login bug"` |
| `status` | | Workflow status | `todo`, `doing`, `done`, `backlog`, `ideas` |
| `prio` | `priority` | Priority level | `high`, `med`, `low`, `1`, `2`, `3` |
| `tags` | `keywords` | Labels (single or quoted list) | `backend` or `"backend, api, urgent"` |
| `assignee` | `owner`, `assigned` | Who's responsible | `@alice`, `team-backend` |
| `created` | `date`, `createddate` | Created/reference date | `2025-01-15` |
| `updated` | `modified`, `mod` | Last modified date | `2025-01-18` |
| `on` | `ondate`, `on-date`, `scheduled` | Date the item happens or is scheduled for | `2025-01-15` (recommended), `tomorrow`, `third Tuesday of next month` |
| `due` | `duedate` | Due date | `2025-01-15` (recommended), `tomorrow`, `end of Q3` |
| `id` | | Stable identifier (recommended) | `a1b2c3`, `x7y8z9` |

**Date-valued fields (parser/AI agent guidance):**

The `on` field means the date an item happens or is scheduled for. It is distinct from `due`, which means a deadline, and from `created`/`date`, which means when the item was created or recorded.

Date-valued fields SHOULD use ISO 8601 date strings (`YYYY-MM-DD`, e.g. `2025-01-15`) for unambiguous, machine-readable dates. However, arbitrary natural-language expressions (e.g. `tomorrow`, `next-week`, `end of Q3`, `third Tuesday of next month`) are permitted — Embridge is designed for human authoring flexibility and does not restrict the value to a closed set. Parsers and AI agents MUST be prepared to encounter free-form date text and SHOULD attempt to resolve it to an absolute date when needed; if resolution is not possible or unambiguous, the raw value SHOULD be preserved as-is.

For the standard attachment fields `caption`, `cover` and `type`, see [Attachments](#attachments).

**tags value shape (special rule):**

Tags support both single and multiple values:

- **Single tag (no quotes needed):**
  ```markdown
  tags: backend
  tags:backend
  ```
- **Multiple tags (quoted, comma-separated):**
  ```markdown
  tags: "backend, api, urgent"
  tags: "backend,api,urgent"
  ```

The space after the comma inside quotes is recommended for readability but optional. Both `"backend, api"` and `"backend,api"` are valid.

**Canonical output (tooling export/rewrite guidance):**
- Tooling SHOULD output fields in this canonical order for diff-friendly output:
  `description` → `status` → `prio` → `tags` → `assignee` → `created` → `updated` → `on` → `due` → `id`.
- Tooling SHOULD write canonical field names (not aliases).

**Reader tolerance (parser/import guidance):**
- Field order does not matter when importing/reading — accept any order.
- Parsers SHOULD accept both the canonical field name and its aliases.

**`id` conformance (recommended for round-trip-safe output):**
- For round-trip-safe output, if an `id` field is present, it MUST be unique within the file (across all items and subitems).
- This requirement applies to item/subitem `id` fields only. List/section identifiers from section metadata or the document metadata `lists:` registry are a separate list namespace and MUST NOT be treated as duplicate item IDs.
- The Embridge format does not impose requirements on the shape, casing, or character set of `id` values — the format of IDs is chosen by the user, app, or AI agent generating them.
- When generating IDs, tooling SHOULD use at least 7 characters for collision resistance. Lowercase alphanumeric IDs (e.g. `[a-z0-9]`) are a sensible default, but other schemes (UUIDs, hashes, sequential IDs, etc.) are equally valid.
- Parsers MUST accept any non-empty `id` value and MUST NOT reject items based on ID length, casing, or character set.
- A shared grouping concept SHOULD NOT be represented by reusing the same `id` on multiple items. Prefer a parent item/subitems, list section, or a separate field such as `group`, `batch`, or `project` (declared via `fields:` if needed).

**Parsing notes — duplicate item `id` values:**
- Repeated `id` fields on the same item/subitem are repeated scalar metadata fields; parsers SHOULD use last-wins behavior and SHOULD emit a repeated-field diagnostic when possible.
- Parsers SHOULD NOT assume humans or AI agents always keep item IDs unique; duplicate `id` values are an expected input-quality error.
- Parsers SHOULD detect duplicate item IDs during import and SHOULD surface a warning/event for observability.
- Duplicate-ID resolution is implementation-defined. Parsers MAY:
  - keep the first occurrence and auto-assign new IDs to later duplicates (recommended default), OR
  - import with collisions flagged for later repair, OR
  - reject import in strict-validation mode.
- If tooling rewrites/exports after import, emitted item IDs MUST be unique within the file.

**Note — why at least 7 characters?** 7-character lowercase alphanumeric IDs provide 36^7 ≈ 78.4 billion combinations. Collision probability reaches ~1% around 39,500 items (birthday paradox). For typical personal/small-team usage (hundreds to a few thousand items), the collision probability is effectively negligible. Longer IDs or other formats (UUIDs, hashes) are fine — use whatever suits your workflow.

### Comments (Optional)

Comments attach notes to items/subitems. Unlike descriptions (which are a single explanatory text), comments are multiple entries that accumulate over time. Like other metadata, author and timestamp are optional.

**Syntax (examples):**

```markdown
> comment text
> @author: comment text
> [timestamp]: comment text
> @author [timestamp]: comment text
```

**Example:**

```markdown
- [ ] Fix pagination bug
prio: high, id: abc123d
> check the offset calculation
> @alice [2025-01-20]: confirmed on page 3
```

**Validity (Basic Embridge):**
- Comment lines MUST contain one or more `>` characters as the first non-whitespace content. Leading spaces determine ownership by matching item marker indentation columns: a `>` line indented to the same marker column as an item/subitem belongs to that item/subitem.
- Author and timestamp are OPTIONAL
- If present, author MUST be prefixed with `@`: `@username`. A bare `username` without `@` is not recognized as an author — the entire text (including the word before the colon) is treated as comment content. This prevents natural-language colons (e.g., `> note: remember to update`) from being misinterpreted as authored comments.
- If present, timestamp format: ISO 8601 date, optionally with time (`2025-01-20` or `2025-01-20 14:30`)
- Comment block belongs to the item/subitem directly above it
- Comment block ends at next item line (marker), heading (`#`), or non-`>` line

**Threading (replies):**
Multiple `>` characters indicate reply depth:
- `>` = top-level comment
- `>>` = reply to a comment
- `>>>` = reply to a reply

```markdown
- [ ] Refactor auth
id: abc123d
> @alice [2025-01-20]: Starting refactor today
>> @bob [2025-01-21]: Use the new OAuth library
>> @alice [2025-01-22]: Good idea, will do
> @charlie [2025-01-23]: Ready for review
```

**Multiline comments:**
Continuation lines use the same `>` prefix without author/timestamp:

```markdown
- [ ] Complex feature
id: def456a
> @alice [2025-01-20]: This needs careful review.
> The API changed since v2.0 and we need to
> handle backwards compatibility.
```

**Comments on subitems:**

```markdown
- [ ] Main task
prio: high, id: a1b2c3d
> starting today
  - [ ] Subtask one
  id: x1y2z3e
  > @bob: I'll handle this
```

**Canonical output (tooling export/rewrite guidance):**
- Tooling MAY add author/timestamp when context is available (e.g., current user, current date)
- Tooling SHOULD preserve existing comment formatting and content
- Tooling SHOULD output comments after the item metadata block (if any), before the next item

**Reader tolerance (parser/import guidance):**
- Parsers SHOULD accept comments with or without author/timestamp
- Parsers SHOULD preserve the threading depth (count of `>` characters)
- Parsers SHOULD treat continuation lines (no author/timestamp) as part of the previous comment
- Comment ownership is determined by matching the comment's leading-space column to the most recent item at the same marker indentation. If there is no exact match, parsers SHOULD fall back to the nearest recent item with a compatible shallower indentation, and then to the most recent item/subitem above.

**Notes (parsing):**
- **Precedence:** Comment lines (`>`) MUST be detected before checking for metadata patterns. Lines like `> @alice: text` contain substrings matching `key: value` syntax, but the leading `>` takes precedence.
- A comment line closes metadata eligibility for the current item/subitem block. Later metadata-like lines MUST NOT be attached to that item as normal metadata; parsers SHOULD diagnose or preserve those lines as non-conformant import data according to their existing free-form preservation behavior.
- **Author prefix:** The `@` prefix is REQUIRED for author detection. `> @alice: comment` → author="alice", but `> alice: comment` → content="alice: comment" (no author parsed, entire text is content). This avoids ambiguity with natural-language colons.
- **Colon requirement:** The colon (`:`) before content is required when author or timestamp is present. Without it, the entire text is treated as content: `> @alice: comment` → author="alice", but `> @alice comment` → content="@alice comment" (no author parsed).

### Attachments

Readers MUST recognize an attachment when the entire trimmed item title consists of one supported inline link or image and a valid ending. This applies at every depth, after any marker and optional checkbox, in either syntax mode. Preserve an existing checkbox, ignore it for attachment semantics, and do not add one during normalization. An attachment ID is optional.

```markdown
- Inspect the pump
  - ![Front view](photos/pump.jpg) caption: "Intake, left side", cover: true
  - [Recording](media/run 'type: video')
  - [Manual](<docs/pump manual.pdf> "Service guide")
  pages: 12-18
```

**Recognition.** Embridge’s patterns define the supported subset of inline links and images. Match the link prefix against the first pattern below. If the first pattern fails, try the v0.2.2 fallback. Validate the ending once, using the matched pattern. These patterns operate on one line. The final group captures the entire ending for validation.

```regex
^(!?)\[((?:\\.|[^\[\]\\\n]|\[(?:\\.|[^\[\]\\\n])*\])*)\]\(\s*(<(?:\\.|[^>\\\n])*>|(?:\\.|[^\s()\\\n]|\((?:\\.|[^\s()\\\n])*\))+)(?:\s+("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\((?:\\.|[^()\\\n])*\)))?\s*\)(.*)$
^(!?)\[((?:\\.|[^\]\\\n])*)\]\(((?:\\.|[^)\\\n])+)\)(.*)$
```

Groups 1–3 give the image marker, label and destination. The first pattern accepts one level of balanced brackets in the label, one level of balanced parentheses in a bare destination, and an optional link title (group 4). The fallback takes the entire destination literally, including spaces, with no link title. Strip enclosing angle brackets from an angle-delimited destination and delimiters from a link title. Remove backslash escapes of ASCII punctuation from label, destination and link title. The destination MUST be nonempty. Preserve percent encoding, entities and label markup. The Markdown marker determines `kind` independently of the `type` field.

| Item title | Result |
| --- | --- |
| `[Plan [A]](docs/a(b).pdf)` | Attachment |
| `[Plan](my file.pdf)` | Attachment via fallback |
| `[Plan](<docs/a((b)).pdf>)` | Attachment with literal parentheses |
| `[Plan](docs/a((b)).pdf)` | Ordinary title |
| `docs/a.pdf`, `[Plan][ref]`, `[Plan]()` | Ordinary titles |
| `See [Plan](x)`, `[Plan](x) for review` | Ordinary titles |

**Fields and ownership.** Accept contributions from these locations in order. Later values win. Readers SHOULD report repeated fields or descriptions at the later occurrence, including repeats of an equal value.

1. An optional link title supplies metadata only if its entire unescaped text parses as one or more named fields or a shorthand description. Otherwise preserve it as a tooltip, including an empty tooltip.
2. After the closing `)`, accept whitespace alone, a lone comma, named fields introduced by whitespace or a comma, or a shorthand description introduced by a comma. A shorthand description can precede named fields. Commas separate fields and a final comma is optional.
3. The normal metadata block below belongs to this item. Block values can contain unquoted spaces, and a shorthand description can span lines.

On the attachment line, each unquoted value MUST be one nonempty word containing no whitespace, comma or double quote and MUST NOT start with `//`. Quote other values using [Quoted values](#quoted-values). Apply this grammar to the complete tail and to link titles interpreted as metadata. Standard and custom keys use the same grammar.

If the ending fails, retain the **entire original title** as an ordinary item and discard all inline contributions. Readers SHOULD report the reason when the ending begins with `key:` (with or without a separator) or a comma followed by shorthand. A leading `key://` after the link or optional comma counts as prose and receives no advisory. For example, `[Plan](x) due: next week` stays a title with a warning, and `[Plan](x) due: "next week"` is an attachment.

| Attachment field | Meaning |
| --- | --- |
| `caption` | Short display text. A description can hold longer notes. |
| `cover` | `true` marks a cover for the parent item. Use `false` or omit the field otherwise. Preserve all marked siblings without a diagnostic. A single-cover view SHOULD use the first marked direct attachment in document order. |
| `type` | Optional presentation hint. Recognize `image`, `video`, `audio`, `file` and `link`. MIME types and custom values are valid. Prefer a recognized hint over inference and preserve unknown values without a diagnostic. |

**Output.** Preserve ownership, link/image kind, label, destination, ordinary tooltip, description and all named fields. Source-aware editors SHOULD preserve untouched lines. For new metadata prefer a tail with one space before the first named field, or a comma before description shorthand. The recommended order is shorthand, `caption`, `cover`, `type`, standard fields, custom fields, then `id`. Keep multiline descriptions below. Normalization MUST be idempotent. Put destinations containing spaces or complex parentheses in angle brackets, or use appropriate escaping. Tools writing inline attachment fields SHOULD declare v0.3.0. A previously ordinary title such as `[Plan](x) due: Friday` now carries a field, as does a tooltip such as `"status: draft"`. For v0.2.2 readers, use a plain link with metadata below.

**Using destinations.** Consumers resolving a local path SHOULD percent-decode it and resolve it relative to the document’s directory within host or user permissions. Preserve relative destinations when the base or access is unavailable. For previews, default to HTTP(S) and permitted relative paths. Presentation hints do not authorize execution or access.

### List Sections (H1 Headings)

H1 headings (`# `) define lists/groups. The heading text is the list title. Write literal double quotes once, in pairs. Readers SHOULD diagnose an unpaired quote and MAY preserve the heading as written. Writers MUST emit only titles with paired quotes.

```markdown
# Backlog
- [ ] Item/Task in backlog

# In Progress
- [ ] Item/Task being worked on

# Done
- [x] Completed item/task
```

**Validity (Basic Embridge):**
- List headers are OPTIONAL; items/tasks MAY appear without any list heading.
- If present, list headers MUST start with `# ` (a hash and a space) at column 0.
- Items/tasks belong to the most recent list header above them, or to an implicit default list if none precedes them.

**Canonical output (tooling export/rewrite guidance):**
- List titles are arbitrary (not predefined statuses).
- List titles SHOULD be unique within a file (to avoid ambiguity).
- When exporting, tooling SHOULD add a list heading for items that lack one.

**Reader tolerance (parser/import guidance):**
- Parsers SHOULD tolerate duplicate list titles.
- Parsers SHOULD accept items without a preceding list heading.
- The `status` field is independent of list membership. When an explicit `status:` value conflicts with the containing section heading (e.g., an item under `# Done` with `status: todo`), tools SHOULD treat the `status:` field as authoritative.

**Section metadata / description (tolerated, not recommended):**

A section metadata block MAY appear immediately after an H1 list heading, before the first item or comment. It contains one or more consecutive lines that are clearly not list items and are one of:

- a metadata field line of comma-separated `key: value` pairs, or
- a quoted description shorthand (`"..."`) that is clearly not a list item (for example, it is not preceded by `- ` or `{number}. `).

The block attaches to the list/section, not to any item.

- **Validity (Basic Embridge):** A section metadata block is OPTIONAL and, when present, MUST start on the line directly below the heading, with no intervening blank line. It continues through consecutive metadata field lines and/or quoted description shorthand, and ends at the first item, comment, blank line, or non-metadata line. Section metadata field lines follow the normal field separation rules (`key: value`, comma-separated when multiple fields appear on one line).
- **Reader tolerance (parser/import guidance):** Parsers SHOULD accept it and attach the fields or description to the list/section. Section/list metadata field lines do not need to contain a known key. Parsers, agents, bots, and apps SHOULD preserve unknown or unsupported section/list fields and values for forward compatibility. Human editors SHOULD leave unfamiliar section/list field lines intact unless intentionally removing them. If the same inline section field appears more than once, the later value wins.
- **Caution:** A `key: value` line immediately below a heading is captured as section metadata even when the key is invented (for example, `# Shopping` followed by `remember: buy milk`). To write prose instead, use a comment line (`>`), description shorthand (`"..."`), or a blank line before prose where the selected syntax mode permits it.
- **Preservation recommendation:** When preserving imported inline section/list fields, tools SHOULD prefer one canonical metadata field line directly below the heading, with fields placed next to each other as comma-separated pairs (for example, `status: backlog, future-field: alpha`). Consecutive metadata field lines remain valid but non-canonical reader input, and tooling MAY preserve them during lossless round-trips.
- **Canonical output (tooling export/rewrite guidance):** Inline section metadata is valid but non-canonical. Tools SHOULD NOT newly emit it except to preserve imported fields for lossless round-trips. List IDs directly below headings are reader-tolerance only; canonical list IDs belong in document metadata via `lists:`. List-level data SHOULD be normalized into the document metadata block at the end of the file where a canonical destination exists (e.g. the `lists:` registry). When the same field is provided both inline and in document metadata, the document metadata block wins. In particular, if inline section metadata contains `id:` and the document metadata `lists:` registry also gives that list an ID, parsers, agents, and machines SHOULD use the `lists:` registry ID as the canonical list identity. Imported unknown or unsupported section/list fields SHOULD be preserved for lossless round-trips rather than dropped.

### Document Metadata (HTML Comment)

An HTML comment can contain document-level metadata. Tooling SHOULD write the document metadata block at the end of the file. Parsers SHOULD also accept a document metadata block at the top of the file for reader tolerance, but tooling SHOULD NOT emit new files with document metadata at the top unless preserving an existing file layout.

**Validity (Basic Embridge):**
- The document metadata block is OPTIONAL.

**Canonical output (tooling export/rewrite guidance, round-trip-safe output):**
- Tooling SHOULD include this block for lossless round-trips between tools.
- Tooling SHOULD write this block at the end of the file, after all list content. If tooling imports a file with document metadata at the top and rewrites/normalizes the file, it MAY move the block back to the end.
- For round-trip-safe output, tooling MUST include `title:` (document title) and `format:` (format descriptor).
- Tooling MAY include `lists:` to give list headings stable identifiers.
- Tooling SHOULD include `sync:` (last sync timestamp).
- Tooling SHOULD include `uuid:` (UUIDv7 recommended) to match documents across renames/moves.
- Tooling MAY include `syntax:` to store parser/agent syntax hints in document metadata.
- If `syntax:` is present, tooling SHOULD include a `mode` key.
- Tooling SHOULD omit `syntax:` when using default marker mode and no additional syntax hints.
- Tooling SHOULD write metadata fields in this recommended order for stable diffs: `title` → `sync` → `uuid` → `lists` → `fields` → `syntax` → `format`.

**If the document metadata block is present, each property MUST be on its own line.** This allows values to contain spaces without quoting (e.g., `title: My Project title`).

**Block terminator:** Parsers MUST recognize the block terminator as a line whose trimmed contents are exactly `-->`. A `-->` occurring mid-line inside a value (e.g., `title: Migration --> Phase 2`) does not terminate the block. Tools writing metadata SHOULD avoid emitting a value whose own trimmed line contents would be exactly `-->`.

```markdown
<!--
title: My Project title
sync: 2025-01-15T09:00:00-05:00
uuid: 0188b200-0000-7000-8000-000000000000
lists: "Backlog" a1b2c3d, "In Progress" d4e5f6a, "Done" g7h8i9b
fields: note, sprint, client
format: Embridge v0.3.0, github.com/embridge-foundation/embridge
-->
```

| Field | Description |
|-------|-------------|
| `title` | Document title (required for round-trip-safe output). Tooling MUST generate and maintain this field; if missing, generate a default (e.g., derived from filename/repo) and write it back. Humans are not expected to manually edit document metadata; apps/parsers/AI agents SHOULD keep it up to date. |
| `sync` | ISO 8601 timestamp of last sync |
| `uuid` | Unique document identifier (UUIDv7 recommended) for sync matching across renames/moves |
| `lists` | Optional list registry: `lists: "{List Title}" {id}, "{Title}" {id} ...`. Apps MAY use this to give list headings stable identifiers. If the same list also has an inline section `id:`, this registry ID is canonical and wins on conflict. Registry entries are matched to headings by list title, so the registry is unambiguous only when titles are unique; if multiple lists share a title, parsers SHOULD pair registry entries with same-titled headings in document order, and where that remains ambiguous SHOULD fall back to each list's inline section `id:` rather than forcing a registry ID. |
| `syntax` | Optional syntax hints for parsing/export behavior. The key `mode` selects parsing behavior (e.g., `syntax: mode: marker` or `syntax: mode: blank-lines`) |
| `fields` | Optional comma-separated list of custom metadata key names. Advertises additional item metadata keys for tooling, validation, and UI hints (e.g., `fields: note, sprint, client` or `fields: due-date, start-time`). Unknown item fields are still valid metadata and SHOULD be preserved even when not listed here. See "Standard Fields" for built-in standard keys. |
| `format` | Format descriptor (required for round-trip-safe output), e.g. `Embridge v0.3.0, github.com/embridge-foundation/embridge`. The version number MUST follow the `v{major}.{minor}.{patch}` format (e.g., `v0.3.0`). See [Versioning](#versioning) for parser behavior when version differences are encountered. |

**Reader tolerance (parser/import guidance):**
- Parsers MUST parse known document metadata fields by key name (case-insensitively) and MUST NOT rely on field order.
- Parsers SHOULD recognize document metadata blocks at either the end or the top of the file. If both a full multi-line metadata block and an inline format tag are present, the full block's `format:` field takes precedence.
- Parsers MUST match the format identifier value case-insensitively (e.g. `Embridge` and `embridge` are equivalent in the `format:` field and in inline format tags).
- Parsers SHOULD ignore unknown document metadata fields.

**Syntax hints (`syntax:`)**
- `syntax:` is an optional document-level parser/agent hint field.
- Recommended inline format: comma-separated key/value pairs inside the `syntax:` value.
- `mode` is the primary syntax key:
  - `syntax: mode: marker` (default behavior; marker-based item boundaries)
  - `syntax: mode: blank-lines` (optional extension; blank lines delimit item/subitem blocks)
- Parsers SHOULD ignore unknown syntax keys and SHOULD keep reading the document even if `syntax:` is malformed.
- Parsers SHOULD default to `mode: marker` when `syntax:` is missing, invalid, or has an unknown `mode`.
- Tooling SHOULD preserve `syntax:` on rewrite, and MAY apply supported keys when generating output.
- Exporters/tooling SHOULD NOT emit `syntax: mode: marker` by default; omit `syntax:` unless non-default behavior (for example `mode: blank-lines`) needs to be signaled.
- Basic Embridge validity remains marker-based; `mode: blank-lines` is an optional parsing extension for cooperative tooling/parsers.

**Inline Format Tag (compact alternative)**

A single-line HTML comment containing only `format:` may be used as a lightweight format identifier:

```markdown
<!-- format: Embridge v0.3.0 -->
```

Parsers MUST also tolerate a shorter form that omits the `format:` key, using just the format value:

```markdown
<!-- Embridge v0.3.0 -->
```

The shorter form (`<!-- Embridge v0.3.0 -->`) is only valid as a standalone single-line inline tag. It MUST NOT be used inside a multi-line metadata block.

**Validity (Basic Embridge):**
- The inline format tag is OPTIONAL.
- It contains only the `format:` field. Other document metadata fields (e.g. `title:`, `sync:`) are not supported in the inline form — use the full multi-line metadata block for those.

**Format value:**
- The `format:` value follows the same rules as in the full metadata block (see the `format` field in the table above).
- The repository URL portion is optional: both `Embridge v0.3.0` and `Embridge v0.3.0, github.com/embridge-foundation/embridge` are valid.

**Coexistence with the full metadata block:**
- A file MAY contain both an inline format tag and a full multi-line metadata block.
- When both are present, the `format:` field in the full metadata block takes precedence.
- The inline format tag SHOULD appear at the end of the file, after all items/content.

**When to use:**
- The inline format tag is intended for human-authored files that need minimal format identification without sync metadata.
- Tooling producing round-trip-safe output SHOULD use the full multi-line metadata block instead.

---

## Parsing

This section separates **reading/importing** (parsing) from **writing/exporting** (normalization). A Basic Embridge file can be read without any modifications; normalization is a tooling concern.

### Bootstrap (mode selection)

Before running the main body parser:

1. Parse leading and trailing HTML comment(s) (lightweight pre-pass) to read document metadata keys.
   - Recognize multi-line metadata blocks, inline format tags (`<!-- format: ... -->` or shorter `<!-- embridge v... -->`), or both.
   - Only standalone HTML comments at the leading/trailing document boundaries are document metadata candidates. HTML comment syntax inside item/list metadata values or quoted descriptions remains normal body text.
   - Parse keys and the format identifier case-insensitively. If both forms are present, the full block's `format:` takes precedence.
2. Read `fields:` (if present) as declared custom metadata keys for tooling, validation, and UI hints.
3. Read `syntax:` (if present) and parse `mode`.
4. If `mode: blank-lines` is recognized and supported by the parser, use the blank-lines reader.
5. Otherwise, use marker mode (`mode: marker` default).

This bootstrap behavior is critical because syntax mode can change boundary detection rules.

In either mode, apply [attachment recognition](#attachments) when creating an item, before merging the metadata below it.

### Reader (import / parse-only) — marker mode

```
1. Split file into sections by H1 headings (`# `)
2. For each section:
   a. Section name = list title
   b. Process lines sequentially (maintain "inside_quote" state, initially false):
      i.   If inside_quote is true:
           - Append line to current description buffer
           - If line contains closing `"` → Extract description up to `"`, parse remaining text after `",` as metadata fields, set inside_quote = false
      ii.  Before the first item/comment in a section, consecutive lines that are
           metadata field lines (`key: value`, comma-separated) or quoted
           description shorthand are section metadata; attach them to the list/section.
           Section metadata fields do not require a known key; preserve unknown
           fields/values for forward compatibility. Stop section metadata at the
           first item, comment, blank line, or non-metadata line.
      iii. Line starts with (spaces +) `- ` OR (spaces +) `{number}. ` → New item/task
           - `{number}` is `0` or a base-10 integer without leading zeros; lines like `01. Item` do not match this pattern and are not recognized as items
           - Count leading spaces as the marker indentation column; hierarchy is based on comparing columns, not on fixed 2-space levels
           - Detect marker type: `-` = bullet, `{number}.` = ordered
           - If ordered: extract `{number}` for round-trip preservation (decorative only — not used for ordering)
           - Parse checkbox state and title
      iv.  Line after a `- ` or `{number}. ` line, while item metadata eligibility is open, and does NOT start with `- `, `{number}. `, `# `, or `>` → Potential metadata for item/subitem above
           - Parse consecutive metadata-like lines as one logical metadata block until a boundary line is reached.
           - Boundary lines include list headings, item markers, comment markers, blank lines, document metadata boundary comments, and non-metadata free-form lines.
           - Item markers and list headings MUST be recognized before metadata continuation. A later item marker MUST NOT be consumed as metadata continuation.
           - Comment markers close metadata eligibility for the commented item/subitem block.
           - If line starts with `"` and contains closing `"` → Single-line description shorthand
           - If line starts with `"` but no closing `"` → Begin multiline description, set inside_quote = true
           - Otherwise → Parse comma-separated `key: value` pairs
           - Lines not matching `key: value` pattern or description shorthand are non-conformant (ignore or warn)
      v.   Line starts with (more spaces +) `- ` OR (more spaces +) `{number}. ` → New nested item (child of nearest shallower item)
           - Same parsing as step iii
           - Hierarchy is determined by comparing leading-space columns
      vi.  Line starts with optional spaces + `>` → Comment for item above
           - Count leading spaces as a marker indentation column and attach to the most recent item at that column, falling back as described in comment reader tolerance
           - Count `>` characters to determine reply depth (1=top, 2=reply, 3=reply-to-reply)
           - Parse optional `@author` and `[timestamp]` prefix
           - Remaining text is comment content
           - Continue collecting `>` lines until non-`>` line encountered
           - Continuation lines (no author/timestamp) are part of the previous comment's text
3. Use the document metadata already consumed by the bootstrap pre-pass; leading/trailing metadata comments are not parsed again as body content
```

Note: A metadata field line or quoted description shorthand appearing immediately after a list heading (before the first item/comment, and clearly not itself a list item) is **section metadata** and attaches to the list/section, not an item (see "List Sections (H1 Headings)"). Consecutive section metadata field lines are preserved, including unknown fields. It is tolerated reader input; tooling SHOULD NOT newly emit multiline inline section metadata.

Boundary priority is normative outside an open multiline description: document metadata boundary comments, list headings, item markers, and comment markers MUST be classified before metadata continuation. Once `inside_quote = true`, lines remain description content until the closing delimiter; boundary priority resumes after the description closes. Metadata indentation is visual only and does not create hierarchy.

### Blank-Lines Mode (optional syntax extension)

Blank-lines mode allows items/subitems to be separated by blank lines instead of requiring list markers (`- ` or `{number}. `). It is a **superset** of marker mode: marker syntax is always recognized and takes precedence. The mode is activated by setting `syntax: mode: blank-lines` in document metadata.

Hard rules for `syntax: mode: blank-lines`:

1. **List titles** still use H1 headings (`# ` at column 0).
2. **Marker precedence:** A line starting with (optional leading spaces +) `- ` or (optional leading spaces +) `{number}. ` is ALWAYS parsed as a marker item, using the same rules as marker mode (reader steps ii/iv). Markers take precedence over blank-line boundary detection. Files in blank-lines mode MAY freely mix marker items and blank-line-separated items.
3. **Blank-line boundaries:** For non-marker lines, item/subitem boundaries are determined by blank lines (one or more consecutive empty lines) when `inside_quote` is false.
4. **Section preamble:** Section/list metadata, when present in blank-lines mode, MUST begin on the line directly below the section heading (`# `), with no intervening blank line or preamble text, and may continue only through consecutive section metadata field lines and/or quoted description shorthand. Once a non-empty non-metadata line appears after the heading, section metadata eligibility for that section is closed; later `key: value` lines in the same preamble are preamble text, not section metadata. Preamble text is preserved for round-tripping but MUST NOT be parsed as items. Preamble ends at the first blank line or marker line after the heading. If the implicit first section has no heading, there is no preamble — the first non-empty line starts normal item detection.
5. **Block start:** Each non-marker item/subitem block starts at the first non-empty, non-heading line after a blank-line boundary (outside preamble). The first line of the block is the item/subitem title.
6. **Nesting depth** is determined by leading spaces on the title line: a title is a child of the nearest earlier title with strictly fewer leading spaces. Blank-lines mode has no marker, so writers SHOULD indent children by 2 spaces per level (the marker-width rule does not apply when no marker is present).
7. **Checkboxes (optional):** A blank-line-delimited item title MAY begin with a checkbox (`[ ] `, `[x] `, or `[X] `). Parsers that support blank-lines mode MUST recognize this leading checkbox when present at the start of the title line (after leading spaces), parse it as the item's completion state, and exclude it from the title text. This has the same semantics as a checkbox after a marker in marker mode.
8. **Metadata and comment attachment:** Metadata and comment lines belong to the current block and MUST NOT be separated from their parent item title by a blank line:
   - Metadata lines follow the same `key: value` and quoted-description rules as marker mode.
   - Comment lines (`>`) attach to the current block.
   - A `>` line or metadata-like line that appears after a blank-line boundary with no preceding item in the current block is non-conformant. Parsers SHOULD ignore it and emit a warning.
9. **Multiline description** ownership is quote-scoped:
   - If a description starts with `"` and has no closing quote on that line, parser enters `inside_quote = true`.
   - While `inside_quote = true`, blank lines are part of the description and MUST NOT terminate the block.
   - Block termination by blank line is only allowed when `inside_quote = false`.
10. Consecutive metadata-like lines after a title are parsed as one logical metadata block until a boundary line is reached. Blank lines close the current block and metadata eligibility. Comment lines attach to the current block and close metadata eligibility for later metadata-like lines in that block.
11. **Non-conformant lines:** Free-form lines after a title that do not match metadata, comment, or marker patterns are non-conformant (ignore or warn, implementation-defined).

#### Reader (import / parse-only) — blank-lines mode

```
1. Split file into sections by H1 headings (`# `)
2. For each section:
   a. Section name = list title (from heading, if any)
   b. Collect section metadata and preamble (only when section has an explicit
      heading): starting from the line directly below the heading, first read
      consecutive section metadata syntax (`key: value` field lines or quoted
      description shorthand), if any, and attach it to the list/section. If the
      first non-empty line below the heading is not section metadata, or once a
      non-metadata preamble line has appeared, treat later non-marker lines as
      preamble text even if they look like `key: value`. Preserve preamble but
      do not parse it as items. Stop at the first blank line or marker line. If
      the section has no heading (implicit first section), skip this step (no
      preamble).
   c. Process remaining lines sequentially (maintain "inside_quote" state, initially
      false; maintain "current_block" state, initially null):
      i.   If inside_quote is true:
           - Append line to current description buffer
           - If line contains closing `"` → Extract description up to `"`,
             parse remaining text after `",` as metadata fields,
             set inside_quote = false
      ii.  Line starts with (spaces +) `- ` OR (spaces +) `{number}. ` → New marker item
           - Parse using the same rules as marker mode (checkbox, title, indentation-column hierarchy)
           - Set current_block to this item
      iii. Line is empty → If inside_quote is false, set current_block = null
           (block boundary)
      iv.  current_block is not null AND line starts with optional spaces + `>`
           → Comment for current block
           - Parse as comment (same rules as marker mode step vi)
           - Close metadata eligibility for the current block
      v.   current_block is null AND line starts with optional spaces + `>`
           → Orphaned comment (non-conformant: ignore and emit a warning)
      vi.  current_block is not null AND metadata eligibility is open AND line does not start with `>` AND line
           is non-empty → Potential metadata for current block
           - Consecutive metadata-like lines after a title are parsed as one logical metadata block
           - A blank line closes the block and metadata eligibility
           - A comment line closes metadata eligibility for later metadata-like lines in the block
           - Same parsing rules as marker mode (key: value pairs, description
             shorthand, multiline description detection)
      vii. current_block is null AND line is non-empty → New blank-line-delimited item
           - Count leading spaces as the title indentation column; hierarchy is based on comparing columns
           - Detect checkbox at start of title when present: `[ ] `, `[x] `, `[X] `
           - Remaining text (after spaces and optional checkbox) is the item title
           - Set current_block to this item
3. Use the document metadata already consumed by the bootstrap pre-pass; leading/trailing metadata comments are not parsed again as body content
```

Notes:
- Blank-lines mode is a superset of marker mode: `- ` and `{number}. ` markers are always recognized and take precedence over blank-line boundary detection.
- A parser that does not support blank-lines mode SHOULD fall back to marker mode.
- The `syntax: mode: blank-lines` metadata is critical for parsers to correctly interpret files that use blank-line boundaries.
- Cooperative apps/tools MAY emit blank-lines mode output when explicitly configured, and SHOULD write `syntax: mode: blank-lines`.

### Tooling export/rewrite normalization (optional, recommended for round-trip-safe output)

When exporting/rewriting, tooling MAY normalize files to improve interoperability and round-tripping:

1. If the document metadata block is present or the tooling is producing round-trip-safe output:
   - If `title:` is missing → generate a default and write it back
   - If `format:` is missing → write canonical format descriptor
   - If `syntax:` is present → parse supported syntax keys as output hints; ignore unknown keys
   - If `syntax.mode` is missing/invalid/unknown → default to `mode: marker`
   - If selected mode is `marker` and there are no additional syntax hints → omit `syntax:` from emitted metadata
   - Write metadata fields in recommended order for stable diffs: `title` → `sync` → `uuid` → `lists` → `fields` → `syntax` → `format`
2. For items/tasks:
   - For non-attachment items, if `id` is missing → generate an ID and write it back (recommended for syncing)
   - For non-attachment items, if checkbox is missing → add `[ ]` (or `[x]` if completed), if the tooling chooses to normalize checkboxes
   - Preserve the original marker style (bullet or ordered) and the ordered number when round-tripping
   - Collapse multiline item/subitem metadata to one canonical comma-separated metadata line unless preserving source layout for a lossless round-trip.
   - Repeated scalar metadata fields SHOULD normalize to the last value, with diagnostics or import logs when possible.
3. For inline section/list metadata:
   - Collapse multiline inline metadata to one canonical comma-separated metadata line if the metadata is preserved inline.
   - Prefer canonical document metadata destinations where they exist, such as the `lists:` registry for stable list IDs.

**Inline format tag handling:**
- Tooling producing round-trip-safe output SHOULD use the full multi-line metadata block (not the inline format tag alone).
- The inline format tag is suitable for human-authored files or minimal Embridge format identification.
- If tooling encounters only an inline format tag and needs to add more metadata fields (e.g. `title:`, `sync:`), it SHOULD add a full multi-line metadata block and MAY keep or remove the existing inline tag.

**Key insight:** The marker indentation determines hierarchy. Metadata lines belong to the most recent item above while metadata eligibility is open. Multiline descriptions require stateful parsing to track open quotes.

### Regex Patterns

**Item/Task line (with indentation column) — supports bullet and ordered markers:**
```regex
^( *)(?:- |((?:0|[1-9]\d*))\. )(?:\[([ xX])\] )?(.+)$
```
- Capture group 1: leading spaces (the marker indentation column; compare columns to determine hierarchy)
- Capture group 2: number (if ordered list), or absent/empty (if bullet)
- Capture group 3: checkbox state (space, x, X, or absent)
- Capture group 4: item title

Note: If you want to enforce 1–9 digits for ordered markers at parse-time, use `((?:0|[1-9]\d{0,8}))` instead of `((?:0|[1-9]\d*))`.

**Blank-line item title (blank-lines mode only — no marker, optional checkbox):**
```regex
^( *)(?:\[([ xX])\] )?(.+)$
```
- Capture group 1: leading spaces (the title indentation column; compare columns to determine hierarchy)
- Capture group 2: checkbox state (space, x, X, or absent)
- Capture group 3: item title

Note: This regex is only used in blank-lines mode (reader step vii) for lines that did not match the marker item regex. Apply the marker item regex first; only fall through to this pattern for non-marker lines after a blank-line boundary.

For metadata keys, match `[A-Za-z][A-Za-z0-9-]*\s*:\s*` at the current position. Scan quoted values and shorthand using [Quoted values](#quoted-values), carrying the count across lines for multiline shorthand.

**List heading:**
```regex
^# (.+)$
```

Note: All document metadata key regexes below SHOULD be applied case-insensitively (e.g. `format:` and `Format:` are equivalent).

**List registry line (document metadata):**
```regex
^lists:(.*)$
```

**Fields line (document metadata):**
```regex
^fields:(.*)$
```
Note: Split the captured value on `,` and trim whitespace from each entry to get the list of custom key names.

**Syntax line (document metadata):**
```regex
^syntax:(.*)$
```

**Syntax mode key (within `syntax:` value):**
```regex
(?:^|,\s*)mode:\s*(marker|blank-lines)\s*(?:,|$)
```

**Title line (document metadata):**
```regex
^title:(.*)$
```

**Format line (document metadata):**
```regex
^format:(.*)$
```

**Version extraction (from `format:` value):**
```regex
v(\d+)\.(\d+)\.(\d+)
```
- Group 1: major version
- Group 2: minor version
- Group 3: patch version

**List registry pair.** Match at the current position, starting with the first entry. The title ends at the first quote after an even number of interior quotes that is followed by whitespace, an ID, and the next entry or end of value.

```regex
\s*"((?:[^"]|"[^"]*")*?)"\s+([^\s,"]+)\s*(?:,(?=\s*")|$)
```

Group 1 is the literal heading text and group 2 is the ID. For example, `lists: "Review "A"" abc123d, "Done" def456a` matches headings `Review "A"` and `Done`. Readers SHOULD diagnose malformed entries and titles without a matching heading. Such entries assign no ID. Writers MUST check that the registry reads back as the same titles and IDs. A doubled quote written for v0.2.2 now remains doubled and may prevent a match.

**Document metadata (multi-line block):**
Full document metadata blocks are parsed by line scanning, not by matching the first `-->`.

1. Match an opening line whose trimmed contents are exactly `<!--`.
2. Capture following lines as metadata content.
3. Stop at the first line whose trimmed contents are exactly `-->`.

A `-->` occurring mid-line inside a metadata value does not terminate the block.
This line-scanning rule applies only to standalone leading/trailing HTML comments; HTML comment syntax inside item/list metadata values or quoted descriptions is not a document metadata delimiter.

**Inline format tag (with `format:` key):**
```regex
^<!--\s*format:\s*(.+?)\s*-->$
```
- Capture group 1: format value (e.g. `Embridge v0.3.0`)

**Inline format tag (shorter form, no key):**
```regex
^<!--\s*(embridge\s+v\d+\.\d+\.\d+(?:,\s*.+?)?)\s*-->$
```
- Capture group 1: format value (e.g. `embridge v0.3.0`)

Use these regexes for fast-matching inline format tags specifically. Full document metadata blocks use the boundary line-scanning rule above.

**Comment line (flexible — author and timestamp optional):**
```regex
^( *)(>+)\s*(?:(?:@([^\[\s:]+)\s*)?(?:\[([^\]]+)\]\s*)?:\s*)?(.*)$
```
- Capture group 1: leading spaces (the comment indentation column; match against item marker indentation columns)
- Capture group 2: `>` characters (length = reply depth)
- Capture group 3: author (optional; `@` prefix required for detection, captured without it)
- Capture group 4: timestamp (optional, without brackets)
- Capture group 5: comment text

Examples:
- `> just a note` → depth=1, text="just a note"
- `> @alice: check this` → depth=1, author="alice", text="check this"
- `> [2025-01-20]: note` → depth=1, timestamp="2025-01-20", text="note"
- `> @alice [2025-01-20]: full form` → depth=1, author="alice", timestamp="2025-01-20", text="full form"
- `>> reply here` → depth=2, text="reply here"

---

## Synchronisation

### App → Markdown (export logic from apps)

When the application writes to the `.md` file:

**Tooling export/rewrite guidance:**
1. Tooling SHOULD preserve existing structure and formatting where possible, including marker style (bullet vs ordered).
2. Tooling SHOULD write metadata fields in canonical order: `description` → `status` → `prio` → `tags` → `assignee` → `created` → `updated` → `on` → `due` → `id` (see "Standard Fields (Non-exhaustive)"); tooling SHOULD prefer description shorthand (`"..."`) over explicit `description:` when rewriting.
3. For round-trip-safe output, tooling MUST ensure `title:` exists in document metadata (generate if missing).
4. For round-trip-safe output, tooling MUST ensure `format:` exists in document metadata (generate if missing). Note: an inline format tag (`<!-- format: ... -->`) satisfies the `format:` requirement for output that is not round-trip-safe, but round-trip-safe output SHOULD use the full multi-line metadata block.
5. If `syntax:` is present, tooling MAY apply supported syntax hints during rewrite/export. Tooling SHOULD treat `mode` as parse-critical.
6. Tooling MAY emit blank-lines mode output when explicitly configured (`syntax: mode: blank-lines`), but SHOULD default to marker mode for maximum interoperability.
7. In default marker mode, tooling SHOULD omit `syntax:` from metadata unless non-default syntax behavior must be signaled.
8. Tooling SHOULD update `sync:` in document metadata when a sync/export is performed.
9. Tooling SHOULD write document metadata fields in this recommended order for stable diffs: `title` → `sync` → `uuid` → `lists` → `fields` → `syntax` → `format`.
10. Tooling MUST NOT write app-only data (colors, UI state) to markdown.
11. Tooling SHOULD add an `id` field to any item/task missing one when stable syncing is a goal (attachment items MAY be excluded; see "Attachments").
12. For round-trip-safe output, tooling MUST ensure item `id` values are unique within the document before export. Duplicate imported IDs SHOULD be repaired by assigning new IDs to later duplicates rather than dropping items.
13. Tooling SHOULD collapse multiline metadata to the canonical one-line comma-separated form when normalizing, unless preserving source layout for a lossless round-trip.
14. Tooling MAY add checkboxes (`[ ]` or `[x]`) to items/subitems that don't have one as a normalization step (recommended for consistent rendering), but SHOULD NOT add checkboxes to attachment items (see "Attachments").
15. When rewriting items, tooling SHOULD preserve the original marker style. If an item was authored with `1.`, export as `1.` (not `-`). Tooling MUST NOT emit leading zeros (e.g., write `1.` not `01.`).
16. When generating or rewriting Embridge, tools MUST NOT place list IDs directly below headings. List IDs belong in document metadata via `lists:`. Inline section metadata is valid but non-canonical and should be preserved only when importing existing files for lossless round-trips. Normalize other list-level data into the document metadata block where a canonical destination exists (e.g. the `lists:` registry). Imported unknown or unsupported section/list fields SHOULD be preserved for lossless round-trips rather than dropped.
17. Tooling SHOULD use the document metadata `lists:` registry as the canonical source for list IDs. If an imported inline section `id:` conflicts with the registry ID for the same list, the registry ID wins and the inline value SHOULD be dropped or rewritten on export.

**Renumbering (optional):**
- Ordered marker numbers are purely decorative (see "Ordered marker constraints"). Item order is always determined by position in the file.
- Tools MAY renumber ordered markers for display consistency (e.g., sequential `1.`, `2.`, `3.`) but this is cosmetic only and MUST NOT alter item semantics or ordering.
- **Recommendation:** Preserve original numbers by default; offer renumber as an optional formatting action.

### Markdown → App (import logic into apps)

When the application reads the `.md` file:

**Parser/import guidance:**
1. Parse known document metadata fields by key name (case-insensitively) (`title`, `sync`, `uuid`, `lists`, `syntax`, `fields`, `format`) and do not depend on field order. If `fields:` is present, treat its entries as declared custom metadata keys for tooling, validation, and UI hints.
2. Determine syntax mode from `syntax.mode`; if missing/invalid/unknown, default to `mode: marker`.
3. Use bootstrap behavior: parse metadata first, then parse body using the selected mode (`marker` or `blank-lines`).
4. If present, use the `title:` field as the document title; otherwise derive a fallback title (e.g., filename) without requiring a write.
5. Match lists by heading title and, when present, use the document metadata `lists:` registry as canonical list identity. If inline section metadata also provides a list `id:`, tolerate it, but the registry ID wins on conflict when the title match is unambiguous (see the `lists` field for duplicate-title handling). Preserve unknown inline section/list fields and values for forward compatibility.
6. Build an item-ID index and detect duplicate item `id` values (do not assume humans/AI authored unique IDs). List/section IDs are separate from item IDs and MUST NOT be added to the item-ID index.
7. Resolve duplicate item IDs using implementation-defined parser policy (recommended default: keep first occurrence, auto-assign new IDs to later duplicates, warn).
8. Match items/tasks by `id` when present (after duplicate-resolution policy is applied).
9. Items/tasks with new or missing IDs → create in database (and optionally generate IDs later on export).
10. Items/tasks with known IDs → update database from markdown (markdown wins for content fields).
11. If several items appear to share a group-level identifier, parsers SHOULD treat the shared value as duplicate item IDs unless it is stored in a separate grouping field. Apps MAY preserve or interpret custom grouping fields, but `id` remains item identity.
12. Items/tasks in database but missing from markdown → delete from database (or mark archived, implementation-defined).
13. Apply default values for missing fields.
14. Preserve marker style (where present) and ordered number (decorative) for later export.

### Conflict Resolution

The `.md` file wins for content fields. The application database wins for UI-only fields.

| Field Type | Source of Truth |
|------------|-----------------|
| Document title (`title:` field) | `.md` file |
| Item fields (`title`, `status`, `prio`, `on`, `due`, `tags`, `descr`) | `.md` file |
| List colors, sort order, UI preferences | App database |

---

## Examples

### Minimal Basic Embridge File

```markdown
- Buy apples
- Charge battery
```

List headings are recommended but not required:

```markdown
# To-do
- Buy apples
- Charge battery
```

### Minimal Format Tag (Inline Metadata)

```markdown
- Buy apples
- Charge battery

<!-- format: Embridge v0.3.0 -->
```

The shorter form (without the `format:` key) is also valid:

```markdown
- Buy apples
- Charge battery

<!-- embridge v0.3.0 -->
```

### Minimal Blank-Lines Mode File (Syntax Extension)

```markdown
apples

oranges

pears
"fresh batch"

  golden pears

  green pears

<!--
syntax: mode: blank-lines
-->
```

### Blank-Lines Mode with Mixed Markers

Demonstrates marker precedence — marker items and blank-line-delimited items coexist in the same file:

```markdown
# Tasks
- [ ] Buy apples
prio: high, id: abc123d

oranges
id: ora456b

- [ ] Buy bananas
id: ban789c

<!--
syntax: mode: blank-lines
-->
```

Parser output:
- `Buy apples` — marker item (`- [ ]`), metadata: `prio: high, id: abc123d`
- `oranges` — blank-line-delimited item, metadata: `id: ora456b`
- `Buy bananas` — marker item (`- [ ]`), metadata: `id: ban789c`

### Blank-Lines Mode with Section Preamble

Lines between a heading and the next blank line (that are not markers) are section preamble — preserved but not parsed as items:

```markdown
# Weekly Groceries
Items to pick up this weekend.
Check the pantry before going.

apples

oranges

<!--
syntax: mode: blank-lines
-->
```

Parser output:
- Section preamble (preserved, not items): "Items to pick up this weekend.", "Check the pantry before going."
- `apples` — item
- `oranges` — item

### Blank-Lines Mode with Comments

Comments and metadata attach to the current block — they must not be separated from their parent item by a blank line:

```markdown
Buy apples
"Get the organic ones"
> @alice [2026-01-20]: Check the farmer's market

Buy oranges
prio: low

<!--
syntax: mode: blank-lines
-->
```

Parser output:
- `Buy apples` — item with description `"Get the organic ones"` and comment by alice
- `Buy oranges` — item with metadata `prio: low`

### Blank-Lines Mode with Checkboxes (No Markers)

Blank-line items may optionally begin with a checkbox:

```markdown
[ ] apples

[x] oranges

[X] bananas

pears

<!--
syntax: mode: blank-lines
-->
```

Parser output:
- `apples` — item, checkbox: unchecked
- `oranges` — item, checkbox: checked
- `bananas` — item, checkbox: checked
- `pears` — item, no checkbox

### Blank-Lines Mode: Non-conformant Patterns (Warning Cases)

```markdown
Buy apples

> orphaned comment

Buy oranges
prio: high
status: open

<!--
syntax: mode: blank-lines
-->
```

Parser output:
- `Buy apples` — item
- `> orphaned comment` — **warning:** comment after blank-line boundary with no parent item in current block (non-conformant, ignored)
- `Buy oranges` — item, metadata: `prio: high`, `status: open`

### Minimal Numbered List

```markdown
1. Buy apples
2. Buy oranges
3. Buy bananas
```

### Numbered List with Metadata

```markdown
# Shopping
1. [ ] Buy apples
prio: high, id: abc123d
2. [ ] Buy oranges
tags: fruit, id: def456a
3. [x] Buy bananas
status: done, id: ghi789a
```

### Nested Numbered Items

```markdown
1. [ ] Set up development environment
"Install all required tools and dependencies", id: setup01a
   1. [ ] Install Node.js
   id: node01b
   2. [ ] Install Docker
   id: dockr01
   3. [ ] Clone repository
   id: clone01c

2. [ ] Implement feature
id: impl01d
   1. [ ] Write unit tests
   id: test01e
   2. [ ] Write implementation
   id: code01f
   3. [ ] Update documentation
   id: docs01g
```

### Numbered Items with Comments

```markdown
1. [ ] Fix login bug
prio: high, id: logn01h
> @alice [2026-01-29]: Found the root cause
>> @bob [2026-01-29]: Can you share details?

2. [ ] Optimize database queries
id: db01abc
> check the slow query log
```

### Minimal Round-Trip-Safe File

```markdown
# To-do
- Buy apples
- Charge battery

<!--
title: Items/Tasks
sync: 2025-01-15T09:00:00-05:00
uuid: 0188b200-0000-7000-8000-000000000000
lists: "To-do" a1b2c3d
format: Embridge v0.3.0, github.com/embridge-foundation/embridge
-->
```

### Full-Featured File

```markdown
# Backlog
- [ ] Research caching strategies
status: ideas, prio: high, tags: "research, backend", due: 2025-02-01, id: a1b2c3d
  - [ ] Evaluate Redis
  "Test Redis for session storage", id: s1t2u3f
  - [ ] Evaluate Memcached
  id: v4w5x6g

- Explore new auth library
tags: research, id: b2c3d4h

# To-do
- [ ] Fix pagination bug
"Users report that page 2 shows
duplicate items from page 1.
Check offset calculation.", prio: high, due: 2025-01-20, id: c3d4e5i

- [ ] Update dependencies
created: 2025-01-15, id: d4e5f6a

# In Progress
- [ ] Refactor user service
status: doing, prio: med, id: e5f6g7j

# Done
- [x] Write API documentation
status: done, created: 2025-01-10, id: f6g7h8k

- [x] Set up CI pipeline
id: g7h8i9b

<!--
title: Project Demo
sync: 2025-01-15T09:00:00-05:00
uuid: 0188b200-0000-7000-8000-000000000000
lists: "Backlog" k3m9p2a, "To-do" q7w2e1b, "In Progress" z8x4c3d, "Done" r5t6y7e
format: Embridge v0.3.0, github.com/embridge-foundation/embridge
-->
```

## Rendering Compatibility (Appendix)

Embridge uses Markdown-inspired syntax but deviates from [CommonMark](https://commonmark.org/) in several deliberate ways to prioritize human ergonomics. These deviations mean that Embridge files rendered in a standard Markdown viewer (GitHub, VS Code preview, etc.) will not display with perfect fidelity. This appendix documents the known differences.

### 1. Marker-width nesting indentation (legacy 2-space files)

Conforming Embridge writers indent each child to its parent's content column (`- ` → +2, `1. ` → +3, `10. ` → +4), which matches CommonMark — so newly-written Embridge files render nesting correctly in standard Markdown viewers. Parsers also accept any deeper indent, so legacy files written under the older flat 2-space rule remain valid input. Those legacy files may, however, render nesting incorrectly in CommonMark viewers when an ordered parent has a multi-digit marker:

```markdown
10. [ ] Parent task
  1. [ ] Subtask  ← legacy 2-space child; CommonMark needs 4 spaces here
```

| Viewer | Interpretation |
|---|---|
| **Embridge** | `Subtask` is a child of `Parent task` (deeper indent → child) |
| **CommonMark** | `Subtask` starts a new separate list (needs 4 spaces to be a child of a `10. ` marker) |

**Impact:** Files produced by conforming tooling are CommonMark-compatible for nesting. Only legacy files with multi-digit ordered parents at insufficient indent may render nesting incorrectly.

### 2. Metadata in list paragraphs

In CommonMark, a plain metadata line immediately after item text can continue the same list-item paragraph. A blank line or a new block can change the rendering. Attachment tail fields are visible text after the link. Fields in a Markdown link title may appear as a tooltip.

### 3. `>` repurposed from blockquotes to comments

Embridge uses `>` lines as item-level comments (with optional author, timestamp, and threading). In standard Markdown, `>` denotes a blockquote.

```markdown
- [ ] Refactor auth module
id: abc123d
> @alice [2025-01-20]: Starting refactor today
>> @bob [2025-01-21]: Use the new OAuth library
```

| Viewer | Interpretation |
|---|---|
| **Embridge** | Two comments: a top-level comment by alice and a threaded reply by bob |
| **CommonMark / GitHub** | A blockquote containing `@alice [2025-01-20]: Starting refactor today` and a nested blockquote containing `@bob [2025-01-21]: Use the new OAuth library` |

**Impact:** Comments render as blockquotes in Markdown viewers. Content is readable but loses its semantic meaning as item-attached discussion. Threading via `>>` renders as nested blockquotes, which is visually similar but semantically different.

---

## References

- [CommonMark Spec](https://spec.commonmark.org/)
- [GitHub Flavored Markdown Spec](https://github.github.com/gfm/)
- [Minimal to-do](https://github.com/xpiu/minimal-to-do)

---

## License

This specification is released under the [MIT License](LICENSE).
