'use strict';

const assert = require('assert');
const { parseEmbridge, stringifyEmbridge } = require('../src');

function oneItem(title) {
  const tree = parseEmbridge('- ' + title);
  return { item: tree.lists[0].items[0], diagnostics: tree.diagnostics };
}

// Each failing tail is atomic, even if the link title supplied valid metadata.
for (const [ending, reason] of [
  [' cover: true type: link', /comma/],
  [' caption: ', /empty/],
  [' src: //host', /starting with \/\//],
  [' size: "24" monitor"', /quote/],
  [' caption: "closed" stray', /quote/],
  [', "unclosed', /quote/],
  ['ref: A', /separate/],
  ['{cover: true}', null],
  [' https://mirror.example/', null],
  [', https://mirror.example/', null],
  [' cover true', null],
  [' "a description"', null],
]) {
  const title = '[Plan](x "cover: false")' + ending;
  const { item, diagnostics } = oneItem(title);
  assert.strictEqual(item.title, title.trimEnd());
  assert.strictEqual(item.attachment, null);
  assert.deepStrictEqual(item.fields, {});
  assert.strictEqual(diagnostics.length, reason ? 1 : 0);
  if (reason) assert.match(diagnostics[0].message, reason);
}

for (const [source, label, destination, tooltip] of [
  ['[a [b](x)', 'a [b', 'x', null],
  ['[Plan](<nested/a((b)).pdf>)', 'Plan', 'nested/a((b)).pdf', null],
  ['[Plan](a\\(b\\).pdf)', 'Plan', 'a(b).pdf', null],
  ['[Plan](docs/q&amp;a)', 'Plan', 'docs/q&amp;a', null],
  ['[Plan](<a>b>)', 'Plan', '<a>b>', null],
  ['[P\\]lan](my file.pdf)', 'P]lan', 'my file.pdf', null],
  ['[Plan](x "name: multiple words")', 'Plan', 'x', 'name: multiple words'],
  ['[Plan](x \'name: "bad" extra\')', 'Plan', 'x', 'name: "bad" extra'],
  ['[Plan](x "name: \\"unterminated")', 'Plan', 'x', 'name: "unterminated'],
  ['[Plan](x "")', 'Plan', 'x', ''],
]) {
  const { item, diagnostics } = oneItem(source);
  assert.deepStrictEqual(item.attachment, { kind: 'link', label, destination, linkTitle: tooltip }, source);
  assert.deepStrictEqual(diagnostics, []);
}
for (const source of ['![a [b [c]]](x)', '[Plan](a((b)))', '[Plan]()', '[Plan](<>)', '[Plan][1]']) {
  assert.strictEqual(oneItem(source).item.attachment, null, source);
}

for (const type of ['image', 'video', 'audio', 'file', 'link', 'video/mp4', 'cad']) {
  const tree = parseEmbridge(`- [Media](clip.mp4 (type: ${type}))`);
  const item = tree.lists[0].items[0];
  assert.strictEqual(item.attachment.kind, 'link');
  assert.strictEqual(item.title, '[Media](clip.mp4)');
  assert.strictEqual(item.fields.type, type);
  assert.deepStrictEqual(tree.diagnostics, []);
  const markdown = stringifyEmbridge(tree);
  assert.strictEqual(markdown, `- [Media](clip.mp4) type: ${type}\n`);
  assert.deepStrictEqual(parseEmbridge(markdown), tree);
}

const merged = parseEmbridge([
  '- Check assembly',
  '  - ![Front](old file.jpg) cover: true',
  '  - ![Side](side.jpg \'"From title", vendor: A\'), "From tail", vendor: B, cover: true',
  '  "From block"',
  '  vendor: C',
  '  > Keep for review',
].join('\n'));
const siblings = merged.lists[0].items[0].subitems;
assert.deepStrictEqual(siblings.map(item => item.fields.cover), ['true', 'true']);
assert.strictEqual(siblings[1].description, 'From block');
assert.deepStrictEqual(siblings[1].fields, { vendor: 'C', cover: 'true' });
assert.deepStrictEqual(merged.diagnostics.map(d => d.line), [3, 3, 4, 5]);
const normalized = stringifyEmbridge(merged);
assert(normalized.includes('[Front](<old file.jpg>) cover: true'));
const again = parseEmbridge(normalized);
assert.deepStrictEqual(again.diagnostics, []);
assert.deepStrictEqual(again.lists[0].items[0].subitems[1], siblings[1]);
assert.strictEqual(stringifyEmbridge(again), normalized);

const legacy = parseEmbridge('- [Plan](x)\ncaption: Old copy\n\n<!-- embridge v0.2.2 -->');
assert.match(stringifyEmbridge(legacy), /\[Plan\]\(x\)\ncaption: Old copy/);

for (const value of ['24" monitor', 'He typed ", then: " and left', 'Start "\nend "']) {
  const tree = parseEmbridge('- [Plan](x)');
  tree.lists[0].items[0].description = value;
  assert.throws(() => stringifyEmbridge(tree), /cannot round-trip/);
}
const quoted = parseEmbridge('- Plan\nsize: "24" monitor", pages: 1\nnote: word"');
assert.deepStrictEqual(quoted.lists[0].items[0].fields, { size: '24" monitor', pages: '1', note: 'word"' });
assert.deepStrictEqual(quoted.diagnostics.map(d => d.line), [2, 3]);
assert.throws(() => stringifyEmbridge(quoted), /cannot round-trip/);

const registry = parseEmbridge('# Review "A"\n- Plan\n\n<!--\nlists: "Review ""A""" id1, "Missing" id2\n-->');
assert.strictEqual(registry.lists[0].id, undefined);
assert.deepStrictEqual(registry.diagnostics.map(d => d.line), [5, 5]);
for (const title of ['"Front" desk', 'Say "hi"', 'A "pair" here', '24″ monitors']) {
  const tree = parseEmbridge(`# ${title}\n- Plan\n\n# Done\n- File\n\n<!--\nlists: "${title}" id1, "Done" id2\n-->`);
  assert.deepStrictEqual(tree.lists.map(l => l.id), ['id1', 'id2']);
  assert.deepStrictEqual(tree.diagnostics, []);
  assert.deepStrictEqual(parseEmbridge(stringifyEmbridge(tree)), tree);
}
const badHeading = parseEmbridge('# 24" monitors\n- Plan');
assert.strictEqual(badHeading.diagnostics[0].line, 1);
assert.throws(() => stringifyEmbridge(badHeading), /paired double quotes/);
const malformed = parseEmbridge('<!--\nlists: junk "OK" id\n-->\n# OK');
assert.strictEqual(malformed.diagnostics[0].line, 2);
assert.strictEqual(malformed.lists[0].id, undefined);
const ambiguous = parseEmbridge('# Review\n- Plan');
ambiguous.documentMetadata = { lists: [{ title: 'Review" extra, "more', id: 'id' }] };
assert.throws(() => stringifyEmbridge(ambiguous), /cannot round-trip/);

console.log('Attachment and quote compatibility tests passed');
