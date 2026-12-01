import { parseFragment } from 'parse5';

const skipped = new Set(['script', 'style', 'noscript', 'template', 'button', 'form', 'svg']);
const paragraphs = new Set(['p', 'div', 'section', 'article', 'aside', 'figure', 'figcaption',
  'tr', 'ul', 'ol', 'li', 'blockquote', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

function attr(node, name) {
  return node.attrs?.find(attribute => attribute.name === name)?.value;
}

export function safeUrl(value, base) {
  if (!value) return null;
  try {
    const parsed = new URL(value, base);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

function plainText(node) {
  return node.value ?? (node.childNodes || []).map(plainText).join('');
}

function findTag(node, tag) {
  if (node.tagName === tag) return node;
  for (const child of node.childNodes || []) {
    const found = findTag(child, tag);
    if (found) return found;
  }
}

export function printBlocks(html, base) {
  const blocks = [];
  let text = '';
  let links = [];

  function flush(type) {
    const cleaned = type === 'pre' ? text.trimEnd() : text.replace(/[^\S\n]+/gu, ' ').replace(/ *\n */g, '\n').trim();
    if (cleaned) {
      blocks.push({ type, text: cleaned, ...(links.length ? { links } : {}) });
    }
    text = '';
    links = [];
  }

  function walk(node, type) {
    if (node.nodeName === '#text') { text += node.value; return; }
    const tag = node.tagName;
    if (skipped.has(tag) || attr(node, 'aria-hidden') === 'true') return;
    if (tag === 'br') { text += '\n'; return; }
    if (tag === 'iframe' || tag === 'video' || tag === 'audio') {
      const src = safeUrl(attr(node, 'src') || attr(findTag(node, 'source') || {}, 'src'), base);
      if (src) {
        flush(type);
        const label = attr(node, 'title') || 'Embedded media';
        blocks.push({ type: 'p', text: label, links: [{ text: label, url: src }] });
      }
      return;
    }
    const equation = attr(node, 'data-equation') || attr(node, 'data-latex')
      || (tag === 'math' && attr(node, 'alttext'));
    if (equation) { text += equation; return; }
    if ((attr(node, 'class') || '').split(' ').includes('katex') || tag === 'math') {
      const annotation = findTag(node, 'annotation');
      if (annotation) { text += plainText(annotation); return; }
    }
    if (tag === 'img') {
      const src = safeUrl(attr(node, 'src') || attr(node, 'data-src'), base);
      if (src) {
        flush(type);
        blocks.push({ type: 'image', src, text: attr(node, 'alt') || '' });
      } else if (attr(node, 'alt')) text += attr(node, 'alt');
      return;
    }
    const isBlock = paragraphs.has(tag);
    if (isBlock) flush(type);
    let innerType = type;
    if (/^h[1-6]$/.test(tag)) innerType = 'h';
    if (tag === 'li') innerType = 'li';
    if (tag === 'blockquote') innerType = 'quote';
    if (tag === 'pre') innerType = 'pre';
    const href = safeUrl(tag === 'a' ? attr(node, 'href') : null, base);
    if (href) links.push({ url: href, text: plainText(node).trim() });
    for (const child of node.childNodes || []) walk(child, innerType);
    if (tag === 'td' || tag === 'th') text += '    ';
    if (isBlock) flush(innerType);
  }

  walk(parseFragment(html), 'p');
  flush('p');
  return blocks;
}
