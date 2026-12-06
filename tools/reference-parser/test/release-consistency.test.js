'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { parseEmbridge } = require('../src');

const root = path.resolve(__dirname, '../../..');

const version = require('../package.json').version;
const archive = path.join(root, 'versions', 'v' + version.replace(/\./g, '_'));
const spec = `embridge_format_specifications_v${version}.md`;
const demo = `embridge_output_demo_v${version}.md`;

const RELEASE_FILES = {
  rootSpec: path.join(root, spec),
  archivedSpec: path.join(archive, spec),
  rootDemo: path.join(root, demo),
  archivedDemo: path.join(archive, demo),
  fixtureDemo: path.join(root, 'tests/fixtures/full-output-demo.md'),
};

function runReleaseConsistencyChecks() {
  assert.strictEqual(
    read(RELEASE_FILES.rootSpec),
    read(RELEASE_FILES.archivedSpec),
    'root and archived specifications must match',
  );

  assert.strictEqual(
    read(RELEASE_FILES.rootDemo),
    read(RELEASE_FILES.archivedDemo),
    'root and archived demos must match',
  );

  assert.strictEqual(read(RELEASE_FILES.rootDemo), read(RELEASE_FILES.fixtureDemo), 'fixture must match release demo');
  assert(read(RELEASE_FILES.rootSpec).includes(`**Version:** ${version}`));
  assertListsRegistryMatchesHeadings(RELEASE_FILES.rootDemo);
}

function assertListsRegistryMatchesHeadings(filePath) {
  const input = read(filePath);
  const parsed = parseEmbridge(input, { sourceName: path.basename(filePath) });
  assert.deepStrictEqual(parsed.diagnostics, []);
  assert.strictEqual(parsed.documentMetadata.format.split(',')[0], `Embridge v${version}`);
  const registry = parsed.documentMetadata && parsed.documentMetadata.lists;
  assert(registry, `${relative(filePath)} must include document metadata lists: entries`);

  const headings = parsed.lists.map((list) => list.title);
  const registeredTitles = registry.map((entry) => entry.title);
  assert.deepStrictEqual(
    registeredTitles,
    headings,
    `${relative(filePath)} lists: entries must match H1 headings in order`,
  );
}

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function relative(filePath) {
  return path.relative(root, filePath);
}

if (require.main === module) {
  runReleaseConsistencyChecks();
  console.log('Release consistency checks passed');
}

module.exports = {
  runReleaseConsistencyChecks,
};
