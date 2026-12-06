'use strict';

const { isDescriptionKey, scanQuotedLine } = require('./metadata');
const { detectAttachment } = require('./attachment');
const { parseLists } = require('./document-metadata');

function stringifyEmbridge(document) {
  if (!document || typeof document !== 'object') {
    throw new Error('Expected a parser JSON object');
  }

  const lines = [];
  const lists = Array.isArray(document.lists) ? document.lists : [];
  const registry = document.documentMetadata && Array.isArray(document.documentMetadata.lists)
    ? document.documentMetadata.lists
    : [];

  const format = document.documentMetadata && document.documentMetadata.format;
  const legacyFormat = /^embridge\s+v0\.[012]\.\d+\b/i.test(format || '');
  for (const list of lists) {
    if (lines.length > 0 && lines[lines.length - 1] !== '') lines.push('');
    writeList(lines, list || {}, registry, legacyFormat);
  }

  const metadataLines = formatDocumentMetadata(document.documentMetadata);
  if (metadataLines.length > 0) {
    if (lines.length > 0 && lines[lines.length - 1] !== '') lines.push('');
    lines.push('<!--', ...metadataLines, '-->');
  }

  return `${lines.join('\n')}\n`;
}

function writeList(lines, list, registry, legacyFormat) {
  if (list.title !== null && list.title !== undefined) {
    checkListTitle(list.title);
    lines.push(`# ${String(list.title)}`);
  }

  const fields = Object.assign({}, list.fields || {});
  if (
    list.id &&
    !Object.prototype.hasOwnProperty.call(fields, 'id') &&
    !registryHasList(registry, list)
  ) {
    fields.id = list.id;
  }

  writeMetadataLines(lines, '', list.description, fields);

  for (const line of list.preamble || []) {
    lines.push(String(line));
  }

  const items = Array.isArray(list.items) ? list.items : [];
  for (const item of items) writeItem(lines, item || {}, 0, legacyFormat);
}

function writeItem(lines, item, indent, legacyFormat) {
  const prefix = itemPrefix(item);
  const itemLine = spaces(indent) + prefix.full;
  if (item.attachment && !legacyFormat) {
    writeAttachment(lines, itemLine, item, spaces(indent));
  } else {
    const title = item.attachment ? attachmentLink(item.attachment) : String(item.title || '');
    lines.push(itemLine + title);
    writeMetadataLines(lines, spaces(indent), item.description, item.fields || {});
  }
  writeComments(lines, item.comments || [], indent);

  const childIndent = indent + prefix.marker.length;
  const subitems = Array.isArray(item.subitems) ? item.subitems : [];
  for (const subitem of subitems) writeItem(lines, subitem || {}, childIndent, legacyFormat);
}

function attachmentLink(attachment) {
  const { kind, label, destination, linkTitle } = attachment;
  if (!['link', 'image'].includes(kind) || typeof label !== 'string' || !destination ||
      typeof destination !== 'string' || /[\r\n]/.test(label + destination + (linkTitle || ''))) {
    throw new Error('Expected a single-line attachment label, destination and optional tooltip');
  }
  const escapedLabel = label.replace(/[\\[\]]/g, '\\$&');
  let path = destination.replace(/\\/g, '\\\\');
  if (/[\s()<>]/.test(path)) path = '<' + path.replace(/>/g, '\\>') + '>';
  let tooltip = '';
  if (linkTitle != null) tooltip = ' "' + linkTitle.replace(/["\\]/g, '\\$&') + '"';
  const link = `${kind === 'image' ? '!' : ''}[${escapedLabel}](${path}${tooltip})`;
  const parsed = detectAttachment(link);
  if (!parsed || !parsed.attachment || parsed.attachment.destination !== destination ||
      parsed.attachment.label !== label || parsed.attachment.linkTitle !== (linkTitle ?? null)) {
    throw new Error('Attachment cannot round-trip. Check the destination and whether the tooltip reads as metadata.');
  }
  return link;
}

const ATTACHMENT_ORDER = ['caption', 'cover', 'type', 'description',
  'status', 'prio', 'tags', 'assignee', 'created', 'updated', 'on', 'due'];

function attachmentFieldRank(key) {
  if (key.toLowerCase() === 'id') return ATTACHMENT_ORDER.length + 1;
  const rank = ATTACHMENT_ORDER.indexOf(isDescriptionKey(key) ? 'description' : key.toLowerCase());
  return rank < 0 ? ATTACHMENT_ORDER.length : rank;
}

function writeAttachment(lines, prefix, item, indent) {
  let link = attachmentLink(item.attachment);
  const fields = item.fields || {};
  const keys = Object.keys(fields);
  const lastNamed = keys.filter(isDescriptionKey).pop();
  const shorthand = item.description != null && (!lastNamed || fields[lastNamed] !== item.description);
  // A later shorthand may override a named description. Keep both in source order.
  const below = shorthand && (lastNamed || item.description.includes('\n'));
  if (shorthand && !below) link += ', ' + quoteMultilineValue(item.description);
  const sortedKeys = keys.sort((a, b) => attachmentFieldRank(a) - attachmentFieldRank(b));
  const tail = sortedKeys.map(key => `${key}: ${formatMetadataValue(fields[key], true)}`).join(', ');
  if (tail) link += (shorthand && !below ? ', ' : ' ') + tail;
  lines.push(prefix + link);
  if (below) lines.push(indent + quoteMultilineValue(item.description));
}

function itemPrefix(item) {
  const marker = markerPrefix(item.marker);
  const checkbox = checkboxPrefix(item.completed);
  return {
    marker,
    full: `${marker}${checkbox}`,
  };
}

function markerPrefix(marker) {
  if (marker && marker.type === 'ordered') {
    const number = Number.isInteger(marker.number) && marker.number >= 0 ? marker.number : 1;
    return `${number}. `;
  }
  return '- ';
}

function checkboxPrefix(completed) {
  if (completed === true) return '[x] ';
  if (completed === false) return '[ ] ';
  return '';
}

function writeMetadataLines(lines, indent, description, fields) {
  const keys = Object.keys(fields || {});
  const lastNamed = keys.filter(isDescriptionKey).pop();

  if (description !== null && description !== undefined && !lastNamed) {
    const fieldText = formatFields(fields);
    const descriptionText = quoteMultilineValue(description);
    lines.push(`${indent}${fieldText ? `${descriptionText}, ${fieldText}` : descriptionText}`);
    return;
  }

  const fieldText = formatFields(fields);
  if (fieldText) lines.push(`${indent}${fieldText}`);
  if (lastNamed && description != null && fields[lastNamed] !== description) {
    lines.push(indent + quoteMultilineValue(description));
  }
}

function formatFields(fields) {
  return Object.keys(fields || {})
    .map((key) => `${key}: ${formatMetadataValue(fields[key])}`)
    .join(', ');
}

function formatMetadataValue(value, inline = false) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[\r\n]/.test(text)) throw new Error('A named field must fit on one line');
  if (text === '' || /[",]/.test(text) || /^\s|\s$/.test(text) ||
      (inline && (/\s/.test(text) || text.startsWith('//')))) return quoteMultilineValue(text);
  return text;
}

function quoteMultilineValue(value) {
  const quoted = '"' + value + '"';
  const lines = quoted.split('\n');
  let odd = false;
  for (const [index, line] of lines.entries()) {
    const scan = scanQuotedLine(line, index ? 0 : 1, odd);
    if (scan.close >= 0) {
      if (index === lines.length - 1 && scan.close === line.length - 1 && !quoted.includes('\r')) return quoted;
      break;
    }
    odd = scan.odd;
  }
  throw new Error('Metadata value cannot round-trip. Revise unpaired or ambiguous double quotes.');
}

function writeComments(lines, comments, indent) {
  for (const comment of comments || []) {
    const depth = Number.isInteger(comment.replyDepth) && comment.replyDepth > 0
      ? comment.replyDepth
      : 1;
    const marker = '>'.repeat(depth);
    const textLines = String(comment.text || '').split('\n');
    lines.push(`${spaces(indent)}${marker} ${commentPrefix(comment)}${textLines[0] || ''}`);
    for (const line of textLines.slice(1)) {
      lines.push(`${spaces(indent)}${marker} ${line}`);
    }
  }
}

function commentPrefix(comment) {
  if (comment.author && comment.timestamp) return `@${comment.author} [${comment.timestamp}]: `;
  if (comment.author) return `@${comment.author}: `;
  if (comment.timestamp) return `[${comment.timestamp}]: `;
  return '';
}

function formatDocumentMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object') return [];

  const lines = [];
  if (metadata.title) lines.push(`title: ${metadata.title}`);
  if (metadata.sync) lines.push(`sync: ${metadata.sync}`);
  if (metadata.uuid) lines.push(`uuid: ${metadata.uuid}`);
  if (Array.isArray(metadata.lists) && metadata.lists.length > 0) {
    const value = metadata.lists.map(formatListRegistryEntry).join(', ');
    const parsed = parseLists(value);
    if (!parsed.complete || parsed.entries.length !== metadata.lists.length ||
        parsed.entries.some((entry, i) => entry.title !== metadata.lists[i].title || entry.id !== metadata.lists[i].id)) {
      throw new Error('List registry cannot round-trip. Check title quotes and IDs.');
    }
    lines.push(`lists: ${value}`);
  }
  if (Array.isArray(metadata.fields) && metadata.fields.length > 0) {
    lines.push(`fields: ${metadata.fields.join(', ')}`);
  }
  if (metadata.syntax && metadata.syntax.mode) {
    lines.push(`syntax: mode: ${metadata.syntax.mode}`);
  }
  if (metadata.format) lines.push(`format: ${metadata.format}`);
  return lines;
}

function formatListRegistryEntry(entry) {
  checkListTitle(entry.title);
  return `"${entry.title}" ${entry.id}`;
}

function checkListTitle(title) {
  if (/[\r\n]/.test(title) || (String(title).match(/"/g) || []).length % 2) {
    throw new Error('List title must fit on one line and contain paired double quotes');
  }
}

function registryHasList(registry, list) {
  return registry.some((entry) => entry.title === list.title && entry.id === list.id);
}

function spaces(count) {
  return ' '.repeat(count);
}

module.exports = {
  stringifyEmbridge,
};
