'use strict';

const DESCRIPTION_KEYS = new Set(['description', 'desc', 'descr']);
const KEY = /^([A-Za-z][A-Za-z0-9-]*)\s*:\s*/;
const AFTER_QUOTE = /^\s*(?:$|,\s*(?:$|[A-Za-z][A-Za-z0-9-]*\s*:))/;

// Scan one physical line. A multiline shorthand carries the parity to the next line.
function scanQuotedLine(line, start, odd = false) {
  let recovery = -1;
  for (let i = line.indexOf('"', start); i >= 0; i = line.indexOf('"', i + 1)) {
    if (AFTER_QUOTE.test(line.slice(i + 1))) {
      if (!odd) return { close: i };
      if (recovery < 0) recovery = i;
    }
    odd = !odd;
  }
  return { close: -1, recovery, odd };
}

function parseMetadataLine(raw, inline = false) {
  const fields = {};
  const repeatedKeys = [];
  const problems = [];
  let description = null;
  let rest = raw.trim();
  let unparsedTail = null;

  while (rest) {
    if (!inline && rest.startsWith(',')) {
      rest = rest.slice(1).trimStart();
      continue;
    }
    const match = rest.match(KEY);
    if (!match) {
      unparsedTail = rest;
      break;
    }
    const key = match[1];
    rest = rest.slice(match[0].length);
    let value;
    if (rest.startsWith('"')) {
      const scan = scanQuotedLine(rest, 1);
      let end = scan.close;
      if (end < 0) {
        problems.push(`invalid closing quote for '${key}'; check quote pairs and the following separator`);
        end = scan.recovery >= 0 ? scan.recovery : rest.length;
      }
      value = rest.slice(1, end);
      rest = rest.slice(end + 1).trimStart();
    } else {
      const comma = rest.indexOf(',');
      value = (comma < 0 ? rest : rest.slice(0, comma)).trim();
      rest = comma < 0 ? '' : rest.slice(comma);
      if (value.includes('"')) problems.push(`quote inside unquoted value of '${key}'`);
      else if (inline && !value) problems.push(`empty value for '${key}'; write "" for empty text`);
      else if (inline && value.startsWith('//')) problems.push(`quote the value of '${key}' starting with //`);
      else if (inline && /\s/.test(value)) {
        const nextKey = value.match(/\s+([A-Za-z][A-Za-z0-9-]*)\s*:/);
        problems.push(nextKey ? `missing comma before '${nextKey[1]}'` : `quote the multi-word value of '${key}'`);
      }
    }
    if (Object.hasOwn(fields, key)) repeatedKeys.push(key);
    else if (isDescriptionKey(key) && description !== null) repeatedKeys.push('description');
    fields[key] = value;
    if (isDescriptionKey(key)) description = value;
    rest = rest.slice(1).trimStart(); // consume the comma, if present
  }

  return { fields, description, repeatedKeys, problems, unparsedTail };
}

function parseMetadataFields(raw) {
  return parseMetadataLine(raw).fields;
}

function hasAnyKeyValue(raw) {
  return /[A-Za-z][A-Za-z0-9-]*\s*:/.test(raw);
}

function isDescriptionKey(key) {
  return DESCRIPTION_KEYS.has(String(key || '').toLowerCase());
}

module.exports = {
  scanQuotedLine,
  parseMetadataLine,
  parseMetadataFields,
  hasAnyKeyValue,
  isDescriptionKey,
};
