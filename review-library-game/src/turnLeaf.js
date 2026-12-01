import { element } from './readerPages.js';

export function turnLeaf(leaves, front, back, forward, single, complete) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) {
    complete();
    return () => {};
  }
  const leafWidth = single ? leaves.clientWidth : leaves.clientWidth / 2;
  const height = leaves.clientHeight;
  const shade = element('div', 'leaf-cast-shadow');
  shade.setAttribute('aria-hidden', 'true');
  const overlay = element('div', 'leaf-flight');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.inert = true;
  const strips = [];
  const count = 10;
  const width = leafWidth / count;
  for (let i = 0; i < count; i++) {
    const strip = element('div', 'leaf-strip');
    strip.style.width = (width + .4) + 'px';
    for (const [side, sheet] of [['recto', front], ['verso', back]]) {
      const face = element('div', 'strip-face ' + side);
      const printed = sheet.cloneNode(true);
      printed.style.width = leafWidth + 'px';
      printed.style.height = height + 'px';
      printed.style.left = -(side === 'recto' ? i : count - 1 - i) * width + 'px';
      face.append(printed);
      strip.append(face);
    }
    overlay.append(strip);
    strips.push(strip);
  }
  leaves.append(shade, overlay);
  let frame = 0;
  const start = performance.now();
  function render(now) {
    const time = Math.min(1, (now - start) / 740);
    const eased = time * time * (3 - 2 * time);
    const position = forward ? eased : 1 - eased;
    const lift = Math.sin(Math.PI * position);
    let x = 0, z = 0;
    for (let i = 0; i < strips.length; i++) {
      const along = (i + .5) / strips.length;
      const angle = Math.PI * position + lift * (.48 - along) * 1.5;
      const strip = strips[i];
      strip.style.transform = 'translate3d(' + x + 'px,0,' + z + 'px) rotateY(' + -angle + 'rad)';
      strip.style.setProperty('--turn-shade', String(lift * (.06 + .14 * (1 - along))));
      x += Math.cos(angle) * width;
      z += Math.sin(angle) * width;
    }
    const shadowStart = (single ? 0 : leafWidth) + Math.min(0, x) + leafWidth * lift * .04;
    shade.style.left = shadowStart + 'px';
    shade.style.width = (leafWidth * (.22 + .44 * lift)) + 'px';
    shade.style.opacity = String(lift * .29);
    if (time < 1) frame = requestAnimationFrame(render);
    else {
      shade.remove();
      overlay.remove();
      complete();
    }
  }
  render(start);
  return () => {
    cancelAnimationFrame(frame);
    shade.remove();
    overlay.remove();
  };
}
