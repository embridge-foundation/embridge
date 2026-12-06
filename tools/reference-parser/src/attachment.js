'use strict';

const { parseMetadataLine, scanQuotedLine } = require('./metadata');

// Capture the marker, label, destination, optional tooltip (strict form), and ending.
const STRICT = /^(!?)\[((?:\\.|[^\[\]\\\n]|\[(?:\\.|[^\[\]\\\n])*\])*)\]\(\s*(<(?:\\.|[^>\\\n])*>|(?:\\.|[^\s()\\\n]|\((?:\\.|[^\s()\\\n])*\))+)(?:\s+("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\((?:\\.|[^()\\\n])*\)))?\s*\)(.*)$/;
const LEGACY = /^(!?)\[((?:\\.|[^\]\\\n])*)\]\(((?:\\.|[^)\\\n])+)\)(.*)$/;

function unescapeMarkdown(text) {
  return text.replace(/\\([!-/:-@\[-`{-~])/g, '$1');
}

function parseInline(text) {
  let rest = text.trim();
  let shorthand = null;
  if (rest.startsWith('"')) {
    const { close } = scanQuotedLine(rest, 1);
    if (close < 0) return { problem: 'invalid closing quote for description' };
    shorthand = rest.slice(1, close);
    rest = rest.slice(close + 1).trim().replace(/^,\s*/, '');
  }
  const metadata = parseMetadataLine(rest, true);
  const problem = metadata.problems[0] || (metadata.unparsedTail && 'expected a comma-separated key: value field');
  return { shorthand, metadata, problem };
}

function detectAttachment(title) {
  const strict = STRICT.exec(title);
  const match = strict || LEGACY.exec(title);
  if (!match) return null;
  const ending = match[match.length - 1];
  const destination = strict && /^<(?:\\.|[^>\\])*>$/.test(match[3])
    ? match[3].slice(1, -1) : match[3];
  if (!destination) return null;

  const tail = ending.trimStart();
  const comma = tail.startsWith(',');
  const named = /^\s+[A-Za-z][A-Za-z0-9-]*\s*:/.test(ending);
  let tailPart;
  let problem;
  if (comma || named) {
    tailPart = parseInline(comma ? tail.slice(1) : tail);
    problem = tailPart.problem;
  } else if (tail) {
    problem = 'separate attachment fields from the link with whitespace or a comma';
  }
  if (problem) {
    if (/^\s*,?\s*[A-Za-z][A-Za-z0-9-]*\s*:(?!\/\/)|^\s*,\s*"/.test(ending)) {
      return { problem };
    }
    return null;
  }

  const parts = [];
  let linkTitle = null;
  let link = title.slice(0, title.length - ending.length);
  if (strict && match[4]) {
    linkTitle = unescapeMarkdown(match[4].slice(1, -1));
    const part = parseInline(linkTitle);
    if (!part.problem && (part.shorthand !== null || Object.keys(part.metadata.fields).length)) {
      parts.push(part);
      link = link.slice(0, link.lastIndexOf(match[4])).trimEnd() + ')';
      linkTitle = null;
    }
  }
  if (tailPart) parts.push(tailPart);
  return {
    title: link,
    attachment: {
      kind: match[1] ? 'image' : 'link',
      label: unescapeMarkdown(match[2]),
      destination: unescapeMarkdown(destination),
      linkTitle,
    },
    parts,
  };
}

module.exports = { detectAttachment };
