import { requestBook } from './requests.js';
import { element, fitsScroll, paginate, printBlock, readableBlocks } from './readerPages.js';
import { turnLeaf } from './turnLeaf.js';

const by = id => document.getElementById(id);
const wordsWritten = page => page.reduce((size, block) => size + (block.text?.length || block.links?.length || 1), 0);

function titleLeaf(book) {
  const page = element('article', 'sheet title-leaf');
  if (book.title.length > 70 || (book.author || '').length > 95) page.classList.add('long-title');
  const picture = element('img', 'printers-device');
  picture.src = './paper/printers-device.webp';
  picture.alt = '';
  page.append(element('p', 'volume-imprint', 'THE LESSWRONG REVIEW LIBRARY'),
    element('h2', '', book.title));
  if (book.author) page.append(element('p', 'author-line', book.author));
  page.append(picture);
  if (book.postedAt) page.append(element('p', 'volume-date', String(new Date(book.postedAt).getUTCFullYear())));
  return page;
}

function printedLeaf(book, pages, index, side) {
  if (index === 0) return titleLeaf(book);
  const page = element('article', 'sheet ' + side + '-sheet');
  if (index >= pages.length) return page;
  const text = element('div', 'page-text');
  text.append(...pages[index].map(printBlock));
  page.append(element('div', 'running', side === 'left' ? (book.author || 'LessWrong') : book.title), text, element('span', 'page-folio', String(index + 1)));
  return page;
}

function sectionAt(pages, offset) {
  if (!offset) return 0;
  let seen = 0;
  for (let i = 1; i < pages.length; i++) {
    seen += wordsWritten(pages[i]);
    if (seen > offset - 1) return i;
  }
  return pages.length - 1;
}

function catalogueNote(item) {
  return {...item, blocks:[{type:'p', text:item.note,
    links:[{text:item.sourceTitle, url:item.influenceUrl}]}]};
}

export function makeReader({onCarry, onReturn, onOpen}) {
  const dialog = by('reader'), leaves = by('leaves'), binding = by('binding');
  const scroll = by('scroll-object'), scrollText = by('scroll-text'), paper = scroll.querySelector('.scroll-paper');
  const scrollBottom = scroll.querySelector('.lower-roll');
  const compact = matchMedia('(max-width:690px)'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let book, blocks, pages = [], at = 0, mode = 'loading', generation = 0, pageGeneration = 0;
  let stopTurn, leafInMotion = false, rollAnimations = [], scrollPosition = 0;
  let lastSize = '', scrollSize = '', resizeFrame = 0, swipe;

  function stopMotion() {
    if (stopTurn) stopTurn();
    stopTurn = null;
    leafInMotion = false;
    for (const animation of rollAnimations) animation.cancel();
    rollAnimations = [];
  }

  function setMode(next) {
    mode = next;
    by('page-number').setAttribute('aria-live', next === 'book' ? 'polite' : 'off');
    binding.hidden = next === 'scroll';
    scroll.hidden = next !== 'scroll';
    by('wind').hidden = next !== 'scroll';
    by('prev').hidden = by('next').hidden = next !== 'book';
  }

  function syncScroll() {
    const max = scrollText.scrollHeight - scrollText.clientHeight;
    const progress = max > 1 ? scrollText.scrollTop / max : 0;
    const rolled = scroll.classList.contains('rolled');
    scroll.style.setProperty('--travel', (-scrollText.scrollTop % 150) + 'px');
    scroll.querySelector('.upper').style.setProperty('--roll-scale', String(.88 + .16 * progress));
    scrollBottom.style.setProperty('--roll-scale', String(1.03 - .16 * progress));
    by('page-number').textContent = max > 1 && !rolled ? Math.round(progress * 100) + '% read' : '';
    by('wind').textContent = rolled ? 'Unroll' : 'Roll up';
    by('wind').setAttribute('aria-expanded', String(!rolled));
    by('prev').hidden = by('next').hidden = rolled || max <= 1;
    by('prev').disabled = progress <= .001;
    by('next').disabled = progress >= .999;
    by('prev').setAttribute('aria-label', 'Read up the scroll');
    by('next').setAttribute('aria-label', 'Read down the scroll');
  }

  function measureRoll() {
    const distance = -Math.max(0, scroll.offsetHeight - scrollBottom.offsetHeight - 2);
    scroll.style.setProperty('--roll-distance', distance + 'px');
    scroll.style.setProperty('--roll-center', (-distance / 2) + 'px');
    return distance;
  }

  function wind(opening, animate = true) {
    for (const animation of rollAnimations) animation.cancel();
    rollAnimations = [];
    const distance = measureRoll();
    if (animate && !reduced.matches && typeof paper.animate === 'function') {
      const options = {duration:opening ? 780 : 560, direction:opening ? 'normal' : 'reverse', easing:'cubic-bezier(.29,.07,.17,1)'};
      rollAnimations = [
        paper.animate([{clipPath:'inset(0 0 99% 0)'}, {clipPath:'inset(0 0 0 0)'}], options),
        scroll.animate([{transform:'translateY(' + (-distance / 2) + 'px)'}, {transform:'translateY(0)'}], options),
        scrollBottom.animate([{transform:'translateY(' + distance + 'px) rotate(-1.15deg)'}, {transform:'translateY(0) rotate(0)'}], options),
      ];
    }
    scroll.classList.toggle('rolled', !opening);
    scrollText.inert = !opening;
    syncScroll();
  }

  function renderScroll() {
    setMode('scroll');
    const heading = element('header', 'scroll-heading' + (book.title.length > 70 ? ' long-title' : ''));
    heading.append(element('p', 'volume-imprint', book.influenceUrl ? 'FOUNDATIONS · CATALOGUE NOTE' : 'LESSWRONG'),
      element('h2', '', book.title));
    if (book.author) heading.append(element('p', 'author-line', book.author));
    const copy = element('div', 'scroll-copy');
    copy.append(...blocks.map(printBlock));
    scrollText.replaceChildren(heading, copy);
    scrollSize = [scrollText.clientWidth, scrollText.clientHeight].join('x');
    scrollText.scrollTop = scrollPosition * Math.max(0, scrollText.scrollHeight - scrollText.clientHeight);
    wind(true);
  }

  function paint() {
    const single = compact.matches;
    leaves.replaceChildren(printedLeaf(book, pages, at, 'left'));
    if (!single) leaves.append(printedLeaf(book, pages, at + 1, 'right'));
    by('prev').hidden = by('next').hidden = false;
    by('prev').disabled = !at;
    by('next').disabled = at + (single ? 1 : 2) >= pages.length;
    by('prev').setAttribute('aria-label', 'Previous page');
    by('next').setAttribute('aria-label', 'Next page');
    for (const [direction, available] of [[-1, at > 0], [1, !by('next').disabled]]) {
      if (!available) continue;
      const corner = element('button', 'page-corner ' + (direction < 0 ? 'previous-corner' : 'next-corner'));
      corner.setAttribute('aria-label', direction < 0 ? 'Turn back a leaf' : 'Turn the leaf');
      corner.tabIndex = -1;
      corner.onclick = () => turn(direction);
      leaves.append(corner);
    }
    by('page-number').textContent = 'Page ' + (at + 1) + (!single && at + 1 < pages.length ? '–' + (at + 2) : '') + ' of ' + pages.length;
  }

  async function typeset(offset) {
    const serial = ++pageGeneration;
    stopMotion();
    const gauge = printedLeaf(book, [[], []], 1, 'right');
    gauge.classList.add('paper-gauge');
    gauge.setAttribute('aria-hidden', 'true');
    gauge.inert = true;
    const width = leaves.clientWidth / (compact.matches ? 1 : 2);
    const height = leaves.clientHeight;
    if (width <= 0 || height <= 0) return;
    lastSize = [width,height].join('x');
    gauge.style.width = width + 'px';
    gauge.style.height = height + 'px';
    dialog.append(gauge);
    try {
      const sample = gauge.querySelector('.page-text');
      sample.style.height = Math.max(1, gauge.clientHeight - gauge.querySelector('.running').offsetHeight - gauge.querySelector('.page-folio').offsetHeight
        - parseFloat(getComputedStyle(gauge).paddingTop) - parseFloat(getComputedStyle(gauge).paddingBottom) - parseFloat(getComputedStyle(gauge.querySelector('.running')).marginBottom)) + 'px';
      const result = await paginate(blocks, sample, () => serial === pageGeneration && dialog.open);
      if (!result || serial !== pageGeneration || !dialog.open) return;
      pages = [[], ...(result.length ? result : [[]])];
      at = sectionAt(pages, offset);
      if (!compact.matches) at -= at % 2;
      paint();
    } finally {
      gauge.remove();
    }
  }

  function position() {
    return at === 0 ? 0 : 1 + pages.slice(1, at).reduce((sum, page) => sum + wordsWritten(page), 0);
  }

  function turn(delta) {
    if (mode === 'scroll') {
      if (scroll.classList.contains('rolled')) wind(true);
      else scrollText.scrollBy({top:delta * scrollText.clientHeight * .74, behavior:reduced.matches ? 'auto' : 'smooth'});
      return;
    }
    if (mode !== 'book' || leafInMotion) return;
    const single = compact.matches;
    const to = at + delta * (single ? 1 : 2);
    if (to < 0 || to >= pages.length) return;
    const forward = delta > 0;
    const front = printedLeaf(book, pages, forward ? (single ? at : at + 1) : (single ? to : to + 1), 'right');
    const back = printedLeaf(book, pages, forward ? to : at, 'left');
    const resting = single ? [printedLeaf(book, pages, forward ? to : at, 'left')]
      : [printedLeaf(book, pages, forward ? at : to, 'left'), printedLeaf(book, pages, (forward ? to : at) + 1, 'right')];
    leaves.replaceChildren(...resting);
    leafInMotion = true;
    stopTurn = turnLeaf(leaves, front, back, forward, single, () => {
      leafInMotion = false;
      stopTurn = null;
      at = to;
      paint();
    });
  }

  function notice(message, retry) {
    setMode('loading');
    const leaf = element('article', 'sheet title-leaf');
    leaf.append(element('h2', '', book.title), element('p', 'author-line', message));
    if (retry) {
      const button = element('button', 'retry-text', 'Try again');
      button.onclick = () => open(book);
      leaf.append(button);
    }
    leaves.replaceChildren(leaf);
    if (!compact.matches) leaves.append(element('article', 'sheet right-sheet'));
    by('page-number').textContent = '';
  }

  async function open(item) {
    const serial = ++generation;
    const same = book?.id === item.id && !!blocks;
    const offset = same ? position() : 0;
    ++pageGeneration;
    stopMotion();
    onOpen(item);
    if (!dialog.open) dialog.showModal();
    if (!same) {
      book = item;
      blocks = undefined;
      at = 0;
      pages = [];
      scrollPosition = 0;
    }
    const original = by('original');
    original.href = book.url || 'https://www.lesswrong.com/posts/' + encodeURIComponent(item.id);
    original.textContent = item.influenceUrl ? 'Book details ↗' : 'Original post ↗';
    if (!same) notice('Opening the volume…');
    by('stow').focus({preventScroll:true});
    try {
      if (!same) {
        const loaded = item.influenceUrl ? catalogueNote(item) : await requestBook(item.id);
        if (serial !== generation || !dialog.open) return;
        book = loaded;
        blocks = readableBlocks(book);
        if (!blocks.length) {
          blocks = [{type:'p', text:'Read this work at its original publication.'},
            {type:'refs', links:[{text:'Open original publication', url:book.url}]}];
        }
      }
      original.href = book.url;
      if (fitsScroll(blocks)) renderScroll();
      else {
        setMode('book');
        await typeset(offset);
      }
    } catch (error) {
      if (serial !== generation || !dialog.open) return;
      console.error('Unable to open the volume', error);
      blocks = undefined;
      notice('The text could not be retrieved.', true);
    }
  }

  function close(keep) {
    if (!dialog.open) return;
    if (mode === 'scroll') {
      const amount = scrollText.scrollHeight - scrollText.clientHeight;
      scrollPosition = amount > 1 ? scrollText.scrollTop / amount : 0;
    }
    ++generation;
    ++pageGeneration;
    stopMotion();
    dialog.close();
    if (keep) onCarry(book);
    else {
      book = undefined;
      blocks = undefined;
      onReturn();
    }
  }

  by('prev').onclick = () => turn(-1);
  by('next').onclick = () => turn(1);
  by('wind').onclick = () => wind(scroll.classList.contains('rolled'));
  by('stow').onclick = () => close(true);
  by('return').onclick = () => close(false);
  scrollText.addEventListener('scroll', () => {
    const max = scrollText.scrollHeight - scrollText.clientHeight;
    if (max > 1 && scrollSize === [scrollText.clientWidth, scrollText.clientHeight].join('x')) scrollPosition = scrollText.scrollTop / max;
    syncScroll();
  }, {passive:true});
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(true); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    const forward = event.key === 'ArrowRight' || event.key === 'PageDown';
    const backward = event.key === 'ArrowLeft' || event.key === 'PageUp';
    if (!(forward || backward) || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    event.stopPropagation();
    turn(forward ? 1 : -1);
  });
  leaves.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') swipe = {x:event.clientX, y:event.clientY};
  });
  leaves.addEventListener('pointercancel', () => { swipe = null; });
  leaves.addEventListener('pointerup', event => {
    if (!swipe) return;
    const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > 1.6 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
  });
  const observer = new ResizeObserver(() => {
    if (!dialog.open) return;
    if (mode === 'scroll') {
      const nextSize = [scrollText.clientWidth, scrollText.clientHeight].join('x');
      if (nextSize !== scrollSize) {
        scrollSize = nextSize;
        scrollText.scrollTop = scrollPosition * Math.max(0, scrollText.scrollHeight - scrollText.clientHeight);
      }
      syncScroll();
      measureRoll();
      return;
    }
    if (mode !== 'book' || !blocks) return;
    const size = [leaves.clientWidth / (compact.matches ? 1 : 2),leaves.clientHeight].join('x');
    if (size === lastSize) return;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (dialog.open && mode === 'book') void typeset(position());
    });
  });
  observer.observe(leaves);
  observer.observe(scrollText);
  return {open};
}
