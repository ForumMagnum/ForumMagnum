export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function reference(target) {
  const anchor = element('a', '', target.text || target.label || 'Reference');
  anchor.href = target.url || target.href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return anchor;
}

export function readableBlocks(book) {
  const blocks = [];
  for (const block of book.blocks || []) {
    if (block.text || block.type === 'image') blocks.push(block);
    if (block.type === 'image' && block.text) blocks.push({type:'caption', text:block.text});
    if (block.links?.length) blocks.push({type: 'refs', links: block.links});
  }
  if (book.externalUrl) blocks.push({type: 'refs', links: [{text: 'Read at the publisher', url: book.externalUrl}]});
  return blocks;
}

export function fitsScroll(blocks) {
  const photos = blocks.filter(block => block.type === 'image').length;
  const words = blocks.reduce((total, block) => total + (block.type === 'image' ? 0 : block.text?.match(/\S+/gu)?.length || 0), 0);
  const links = blocks.reduce((total, block) => total + (block.links?.length || 0), 0);
  return photos <= 1 && links <= 8 && words + photos * 70 <= 180;
}

export function printBlock(block) {
  if (block.type === 'refs') {
    const wrap = element('div', 'source-notes');
    for (const target of block.links) {
      if (wrap.childNodes.length) wrap.append(' · ');
      wrap.append(reference(target));
    }
    return wrap;
  }
  if (block.type === 'image') {
    const picture = element('figure');
    const img = element('img');
    img.src = block.src;
    img.alt = block.text || 'Illustration';
    img.loading = 'lazy';
    picture.append(img);
    return picture;
  }
  const tag = {h:'h3', p:'p', quote:'blockquote', li:'p', pre:'pre'}[block.type] || 'p';
  if (block.type === 'caption') return element('p', 'illustration-note', block.text);
  return element(tag, block.type === 'li' && !block.continuation ? 'list-item' : '', block.text);
}

function prefixFits(block, text, length, sample, limit) {
  const candidate = printBlock({...block, text:text.slice(0, length)});
  sample.append(candidate);
  const fits = sample.scrollHeight <= limit + 1;
  candidate.remove();
  return fits;
}

function splitBlock(block, sample, limit) {
  const text = block.text;
  let low = 0, high = text.length - 1;
  while (low < high) {
    const at = Math.ceil((low + high) / 2);
    if (prefixFits(block, text, at, sample, limit)) low = at;
    else high = at - 1;
  }
  if (!low) return 0;
  const chars = text.slice(0, low);
  const trailingWord = chars.match(/\S+$/u);
  if (trailingWord?.index > 0) return trailingWord.index;
  if (/^[\uDC00-\uDFFF]$/u.test(text[low])) return low - 1;
  return low;
}

function divideSinglePage(blocks) {
  const lengths = blocks.map(block => block.text?.length || 1);
  const half = lengths.reduce((sum, amount) => sum + amount, 0) / 2;
  let before = 0;
  for (let i = 0; i < blocks.length; i++) {
    const after = before + lengths[i];
    if (after < half) { before = after; continue; }
    const block = blocks[i];
    if (i > 0 && before >= half * .67) return [blocks.slice(0, i), blocks.slice(i)];
    if (i + 1 < blocks.length && after <= half * 1.33) return [blocks.slice(0, i + 1), blocks.slice(i + 1)];
    if (block.text && block.type !== 'image') {
      const tail = block.text.slice(Math.floor(half - before));
      const space = tail.search(/\s/u);
      const at = Math.min(block.text.length - 1, Math.floor(half - before) + Math.max(0, space));
      if (at > 0) return [
        [...blocks.slice(0, i), {...block, text:block.text.slice(0, at)}],
        [{...block, text:block.text.slice(at), continuation:true}, ...blocks.slice(i + 1)],
      ];
    }
    break;
  }
  return [blocks];
}

export async function paginate(blocks, sample, valid) {
  const limit = sample.clientHeight;
  const pages = [];
  let current = [], started = performance.now();
  function nextPage() {
    pages.push(current);
    current = [];
    sample.replaceChildren();
  }
  const remaining = [...blocks].reverse();
  while (remaining.length) {
    let block = remaining.pop();
    while (block) {
      if (!valid()) return null;
      if (performance.now() - started > 20) {
        await new Promise(requestAnimationFrame);
        if (!valid()) return null;
        started = performance.now();
      }
      const node = printBlock(block);
      sample.append(node);
      if (sample.scrollHeight <= limit + 1) {
        current.push(block);
        break;
      }
      node.remove();
      if (block.type === 'refs' && block.links.length > 1) {
        const half = Math.ceil(block.links.length / 2);
        remaining.push({...block, links:block.links.slice(half)});
        block = {...block, links:block.links.slice(0, half)};
        continue;
      }
      if (current.length && (block.type !== 'p' && block.type !== 'quote' && block.type !== 'pre' || (block.text || '').length < 180)) {
        nextPage();
        continue;
      }
      const end = block.text && block.type !== 'image' && block.type !== 'refs' ? splitBlock(block, sample, limit) : 0;
      if (end) {
        current.push({...block, text:block.text.slice(0, end)});
        block = {...block, text:block.text.slice(end), continuation:true};
        nextPage();
      } else if (current.length) {
        nextPage();
      } else {
        current.push(block);
        nextPage();
        break;
      }
    }
  }
  if (current.length) nextPage();
  return pages.length === 1 ? divideSinglePage(pages[0]) : pages;
}
