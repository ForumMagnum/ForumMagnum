import { writeFileSync } from "node:fs";
const names = [
  "Founders’ Hall",
  "Map Rotunda",
  "The Cloister",
  "Bridge of Sighs",
  "The Reading Theatre",
  "Spiral Stacks",
  "The Clock Archive",
  "The Lantern Hall",
  "Unfinished Galleries",
  "The Scaffold",
];
const originalLevels = [0, 7.6, 15.1, 22.7, 30.3, 38, 45.7, 53.4, 61.1, 68.7];
const levels = originalLevels.map((v, i) => v + i * 6.9);
const baseRise = originalLevels.slice(1).map((v, i) => v - originalLevels[i]);
const tau = Math.PI * 2;
const dot = (a, b) => a.reduce((v, n, i) => v + n * b[i], 0);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b) => a.map((v, i) => v + b[i]);
const scale = (v, k) => v.map((n) => n * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => scale(v, 1 / (Math.hypot(...v) || 1));
const mix = (a, b, t) => add(a, scale(sub(b, a), t));
function buildTower() {
  const batches = [], routes = [];
  let group, yBase = 0, floor = 0, seed = 1651;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function part(name) {
    group = { floor, name, vertices: [], normals: [] };
    batches.push(group);
  }
  function tri(a, b, c) {
    const n = unit(cross(sub(b, a), sub(c, a)));
    if (dot(n, n) < .5) return;
    for (const p of [a, b, c]) {
      group.vertices.push(p[0], p[1] + yBase, p[2]);
      group.normals.push(...n);
    }
  }
  function quad(a, b, c, d) {
    tri(a, b, c);
    tri(a, c, d);
  }
  function solid(base, lid) {
    const n = base.length;
    const flip = dot(cross(sub(base[1], base[0]), sub(base[2], base[0])), sub(lid[0], base[0])) < 0;
    if (flip) {
      base = [...base].reverse();
      lid = [...lid].reverse();
    }
    for (let i = 1; i < n - 1; i++) {
      tri(base[0], base[i + 1], base[i]);
      tri(lid[0], lid[i], lid[i + 1]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(base[i], base[j], lid[j], lid[i]);
    }
  }
  function slab(points, y, t) {
    solid(points.map(([x, z]) => [x, y - t, z]), points.map(([x, z]) => [x, y, z]));
  }
  function rect(x0, x1, z0, z1, y, t) {
    slab([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], y, t);
  }
  function box(x, y, z, w, h, d) {
    rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2, h);
  }
  function prism(a, b, r, sides = 10, r2 = r, angle = 0) {
    const axis = unit(sub(b, a)),
      ex = unit(cross(Math.abs(axis[1]) > .95 ? [0, 0, 1] : [0, 1, 0], axis)),
      ez = cross(axis, ex);
    const ring = (p, rad) =>
      Array.from(
        { length: sides },
        (_, i) =>
          add(
            p,
            add(
              scale(ex, rad * Math.cos(angle + tau * i / sides)),
              scale(ez, rad * Math.sin(angle + tau * i / sides)),
            ),
          ),
      );
    solid(ring(a, r), ring(b, r2));
  }
  const post = (x, z, start, h, r = .23, n = 12) => prism([x, start, z], [x, start + h, z], r, n);
  function panel(a, b, width, thick) {
    const d = unit(sub(b, a)), v = scale(unit([-d[2], 0, d[0]]), width / 2);
    const face = [add(a, v), add(b, v), sub(b, v), sub(a, v)];
    solid(face.map((p) => sub(p, [0, thick, 0])), face);
  }
  function rail(a, b, spacing = 1.6, h = .86) {
    const len = Math.hypot(...sub(b, a)), count = Math.ceil(len / spacing);
    if (!count) return;
    for (let i = 0; i <= count; i++) {
      const p = mix(a, b, i / count);
      prism(p, add(p, [0, h, 0]), .041, 6);
    }
    for (const [rise, r] of [[h, .064], [h * .49, .027]]) {
      prism(add(a, [0, rise, 0]), add(b, [0, rise, 0]), r, 8);
    }
  }
  function arch(x, z, y, r, spring, width = .28, depth = .47, segments = 18) {
    box(x - r - width / 2, y + spring / 2, z, width, spring, depth);
    box(x + r + width / 2, y + spring / 2, z, width, spring, depth);
    for (let i = 0; i < segments; i++) {
      const point = (theta, rad, d) => [x + Math.cos(theta) * rad, y + spring + Math.sin(theta) * rad, z + d];
      const a = Math.PI * i / segments, b = Math.PI * (i + 1) / segments;
      const section = (d) => [point(a, r, d), point(a, r + width, d), point(b, r + width, d), point(b, r, d)];
      solid(section(-depth / 2), section(depth / 2));
    }
  }
  function ring(x, y, z, rx, ry, t, depth, segments = 36) {
    for (let i = 0; i < segments; i++) {
      const a = tau * i / segments, b = tau * (i + 1) / segments;
      const p = (angle, k, d) => [x + (rx + k) * Math.cos(angle), y + (ry + k) * Math.sin(angle), z + d];
      const q = (d) => [p(a, 0, d), p(a, t, d), p(b, t, d), p(b, 0, d)];
      solid(q(-depth / 2), q(depth / 2));
    }
  }
  function column(x, z, y, h, r = .28) {
    post(x, z, y, .18, r * 1.68, 12);
    post(x, z, y + .18, .22, r * 1.35, 12);
    prism([x, y + .4, z], [x, y + h - .38, z], r, 12, r * .88);
    post(x, z, y + h - .38, .2, r * 1.24, 12);
    box(x, y + h - .09, z, r * 3.25, .18, r * 3.25);
  }
  function bookshelf(x, z, y, w, h, filled = true, angle = 0) {
    const local = (
      lx,
      ly,
      lz,
    ) => [
      x + Math.cos(angle) * lx + Math.sin(angle) * lz,
      y + ly,
      z - Math.sin(angle) * lx + Math.cos(angle) * lz,
    ];
    function board(lx, ly, lz, ww, hh, dd) {
      const base = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) =>
        local(lx + a * ww / 2, ly - hh / 2, lz + b * dd / 2)
      );
      solid(base, base.map((p) => add(p, [0, hh, 0])));
    }
    const rows = Math.max(2, Math.floor(h / .63)), row = (h - .19) / rows;
    board(0, h / 2, -.23, w, h, .13);
    for (const xx of [-w / 2 + .065, w / 2 - .065]) board(xx, h / 2, 0, .13, h, .64);
    board(0, h + .025, 0, w + .13, .14, .73);
    board(0, .09, 0, w + .1, .18, .71);
    for (let k = 0; k < rows; k++) {
      const bottom = .16 + k * row;
      board(0, bottom, 0, w, .075, .63);
      if (!filled) continue;
      let at = -w / 2 + .15;
      while (at < w / 2 - .31) {
        const bw = .12 + .14 * random(), bh = row * (.53 + .32 * random()), dep = .24 + .13 * random();
        board(at + bw / 2, bottom + .04 + bh / 2, .045 + random() * .05, bw, bh, dep);
        at += bw + .018 + (random() < .09 ? .17 : 0);
      }
    }
  }
  function desk(x, z, y, w = 1.8) {
    box(x, y + .93, z, w, .15, 1);
    for (const s of [-1, 1]) box(x + s * w * .37, y + .44, z, .17, .86, .76);
    box(x + .19, y + 1.06, z - .05, .44, .1, .32);
    box(x, y + .49, z + .91, .62, .12, .59);
    box(x, y + .79, z + 1.15, .62, .52, .09);
    for (const s of [-1, 1]) box(x + s * .22, y + .23, z + .91, .09, .47, .47);
  }
  function roundDeck(x, z, y, r, t, n = 24) {
    post(x, z, y - t, t, r, n);
  }
  function annulus(cx, cz, y, inner, outer, a, b, depth, n = 24) {
    for (let i = 0; i < n; i++) {
      const s = a + (b - a) * i / n, e = a + (b - a) * (i + 1) / n;
      const p = (q, r) => [cx + Math.cos(q) * r, cz + Math.sin(q) * r];
      slab([p(s, inner), p(e, inner), p(e, outer), p(s, outer)], y, depth);
    }
  }
  function finial(x, z, y, h = 1.45) {
    post(x, z, y, h * .32, .11, 8);
    prism([x, y + h * .32, z], [x, y + h * .43, z], .22, 8, .32);
    prism([x, y + h * .43, z], [x, y + h * .80, z], .30, 8, .24);
    prism([x, y + h * .80, z], [x, y + h, z], .32, 8, .025);
  }
  function buttress(x, z, y, h, r) {
    const shape = (w, yy) => [[x - w, yy, z - w], [x - w, yy, z + w], [x + w, yy, z + w], [x + w, yy, z - w]];
    solid(shape(r * 1.55, y), shape(r, y + h));
    box(x, y + h - .10, z, r * 2.55, .2, r * 2.55);
  }
  function balcony(x, z, y, r, a, b) {
    annulus(x, z, y, .04, r, a, b, .30, 24);
    for (let i = 0; i < 8; i++) {
      const p = (j) => [x + Math.cos(a + (b - a) * j / 8) * r, y, z + Math.sin(a + (b - a) * j / 8) * r];
      rail(p(i), p(i + 1), 2, .76);
    }
  }
  function flight(a, b, w, guards = true) {
    const delta = sub(b, a),
      dist = Math.hypot(delta[0], delta[2]),
      side = scale(unit([-delta[2], 0, delta[0]]), w / 2);
    if (!dist) throw Error("Vertical stair flight");
    const steps = Math.max(1, Math.round(Math.abs(delta[1]) / .179));
    panel(a, b, w, .21);
    for (let k = 0; k < steps; k++) {
      const s = mix(a, b, k / steps), e = mix(a, b, (k + 1) / steps);
      const h = e[1], d = scale(unit([delta[0], 0, delta[2]]), .018);
      const s0 = sub([s[0], h, s[2]], d), e0 = [e[0], h, e[2]];
      const top = [add(s0, side), add(e0, side), sub(e0, side), sub(s0, side)];
      solid(top.map((p) => sub(p, [0, Math.abs(delta[1]) / steps + .055, 0])), top);
    }
    if (guards) {
      for (const k of [-1, 1]) rail(add(a, scale(side, k * .94)), add(b, scale(side, k * .94)), 1.35);
    }
  }
  function flat(a, b, w, guard = true) {
    panel(a, b, w, .27);
    if (guard) {
      const d = sub(b, a), v = scale(unit([-d[2], 0, d[0]]), w * .47);
      for (const k of [-1, 1]) rail(add(a, scale(v, k)), add(b, scale(v, k)));
    }
  }
  function helix(cx, cz, r, w, rise, angle, sweep) {
    const count = Math.round(rise / .176),
      point = (t, rr, h) => [cx + Math.cos(angle + sweep * t) * rr, h, cz + Math.sin(angle + sweep * t) * rr];
    for (let k = 0; k < count; k++) {
      const a = k / count, b = (k + 1) / count;
      const h = b * rise;
      const face = [
        point(a, r - w / 2, h),
        point(a, r + w / 2, h),
        point(b, r + w / 2, h),
        point(b, r - w / 2, h),
      ];
      solid(face.map((p) => sub(p, [0, .27, 0])), face);
      if (k % 2 === 0 || k === count - 1) {
        const e = Math.min(count, k + 2) / count;
        for (const rr of [r - w * .48, r + w * .48]) {
          const p = point(a, rr, a * rise), q = point(e, rr, e * rise);
          prism(p, add(p, [0, .86, 0]), .043, 6);
          prism(add(p, [0, .86, 0]), add(q, [0, .86, 0]), .06, 8);
        }
      }
    }
    post(cx, cz, 0, rise + .25, .19, 12);
    for (let i = 0; i < count; i += 5) {
      const t = (i + .7) / count;
      prism([cx, t * rise - .47, cz], point(t, r + w * .36, t * rise - .17), .076, 8);
    }
  }
  function pierArch(x, z, y, r, spring, width = .4, depth = .68) {
    arch(x, z, y, r, spring, width, depth);
    for (const s of [-1, 1]) {
      box(x + s * (r + width / 2), y + .18, z, width + .25, .36, depth + .18);
      box(x + s * (r + width / 2), y + spring, z, width + .22, .16, depth + .16);
    }
  }
  function wheel(x, y, z, r) {
    prism([x, y, z - .17], [x, y, z + .028], r * .93, 48);
    for (let i = 0; i < 60; i++) {
      const a = tau * i / 60, rr = i % 5 ? r * .81 : r * .73;
      prism(
        [x + rr * Math.cos(a), y + rr * Math.sin(a), z + .088],
        [x + r * .86 * Math.cos(a), y + r * .86 * Math.sin(a), z + .088],
        i % 5 ? .022 : .045,
        6,
      );
    }
    ring(x, y, z, r * .85, r * .85, r * .15, .18);
    for (let i = 0; i < 12; i++) {
      const a = tau * i / 12, p = (rr, dep) => [x + rr * Math.cos(a), y + rr * Math.sin(a), z + dep];
      prism(p(r * .66, .12), p(r * .81, .12), .048, 5);
      if (i % 3 === 0) prism(p(r * .64, .08), p(r * .83, .08), .073, 6);
    }
    for (const [ax, ay] of [[r * .48, r * .59], [-r * .52, r * .15]]) {
      const side = unit([-ay, ax, 0]),
        origin = [x, y, z + .22],
        tip = [x + ax, y + ay, z + .22],
        middle = mix(origin, tip, .46);
      const diamond = [
        sub(origin, scale(sub(tip, origin), .13)),
        add(middle, scale(side, .12)),
        tip,
        sub(middle, scale(side, .12)),
      ];
      solid(diamond, diamond.map((p) => add(p, [0, 0, .08])));
    }
    prism([x, y, z - .06], [x, y, z + .24], .15, 12);
  }
  function mainArcade(y, z, arches, r, spring) {
    for (const x of arches) pierArch(x, z, y, r, spring, .30, .55);
  }
  function stackRun(x0, x1, z, y, h, filled = true) {
    const count = Math.max(1, Math.round((x1 - x0) / 2.35));
    for (let k = 0; k < count; k++) {
      const w = (x1 - x0) / count;
      bookshelf(x0 + (k + .5) * w, z, y, w - .10, h, filled);
    }
  }
  function lattice(a, b, top) {
    const a2 = add(a, [0, top, 0]), b2 = add(b, [0, top, 0]);
    prism(a, b, .095, 8);
    prism(a2, b2, .095, 8);
    const n = Math.ceil(Math.hypot(...sub(a, b)) / 1.75);
    for (let k = 0; k < n; k++) {
      const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n);
      prism(k % 2 ? p : add(p, [0, top, 0]), k % 2 ? add(q, [0, top, 0]) : q, .075, 7);
    }
  }
  const leftEnds = [2.4, 1.5, 3.3, 2.1, 2.95, 2.95, 1.6, 2.8, 2.45, 2.3];
  const rightEnds = [1.9, 2.95, 2.95, 1.8, 2.2, 1.5, 2.65, 2.5, 2.7, 2.5];
  const wings = [
    [-7.9, -3.35, 3.15, 7.5],
    [-7.6, -3.85, 3.4, 7.95],
    [-7.65, -4.4, 3.6, 7.8],
    [-7.3, -4.1, 4.2, 7.9],
    [-7.9, -3.55, 4.6, 7.6],
    [-8.1, -3.8, 3.15, 7.55],
    [-7.8, -4.95, 3.7, 7.85],
    [-7.7, -3, 3.05, 7.85],
    [-7.5, -4.4, 3.8, 7.5],
    [-7.2, -4.2, 4, 7.3],
  ];
  const paths = [
    [[-5.6, 0, 3.65], [-.9, 3.3, 5.35], [.55, 3.3, 5.35], [5.55, 7.6, 3.65]],
    null,
    [[6, 0, 3.8], [6, 2.65, 7.7], [4.2, 2.65, 7.7], [-5.7, 7.6, 3.75]],
    [[-5.7, 0, 3.75], [-5.7, 3.0, 8.1], [-1.8, 3, 6.55], [2.2, 3, 5.1], [6, 7.6, 1.15]],
    null,
    [[-5.6, 0, 3.65], [-.6, 3.25, 6.6], [2.1, 3.25, 6.6], [5.75, 7.7, 1.2]],
    [[-5.65, 0, 2.5], [-5.65, 3.25, 7.25], [-3.8, 3.25, 7.25], [5.7, 7.7, 3.5]],
    [[5.7, 0, 3.6], [.35, 3.55, 6.65], [-1.4, 3.55, 6.65], [-5.65, 7.7, 2.45]],
    [[-5.75, 0, 3], [-5.75, 3.4, 7.7], [-3.65, 3.4, 7.7], [5.7, 7.6, 3.6]],
  ];
  for (const i of [0, 2, 5, 6, 8]) paths[i] = paths[i].map(([x, y, z]) => [-x, y, z]);
  paths[3][4] = [6.1, 7.6, 4.0];
  paths[5][3] = [-5.75, 7.7, 3.9];
  paths[7][3] = [-5.8, 7.7, 3.95];
  paths[6] = [[5.72, 0, 2.7], [5.72, 3.65, 8.05], [7.97, 3.65, 8.05], [7.97, 7.7, 2.2]];
  paths[7][0] = [-5.9, 0, 3.25];
  paths[7][1] = [-3.65, 3.55, 8.15];
  paths[7][2] = [-2.0, 3.55, 8.15];
  paths[7][3] = [6.0, 7.7, 3.35];
  paths[8] = [[-5.75, 0, 3], [-5.75, 3.4, 7.7], [-3.65, 3.4, 7.7], [5.7, 7.6, 3.6]];
  const spirals = { 1: { cx: 5.55, cz: 5.65, r: 2.21 }, 4: { cx: -5.65, cz: 5.65, r: 2.21 } };
  function endpoints(i) {
    if (paths[i]) return [paths[i][0], paths[i][paths[i].length - 1]];
    const { cx, cz, r } = spirals[i];
    return [[cx - r * .5, 0, cz - r * Math.sqrt(3) / 2], [
      cx + r * .5,
      baseRise[i],
      cz - r * Math.sqrt(3) / 2,
    ]];
  }
  function dock(i, stair, start) {
    const p = endpoints(stair)[start ? 0 : 1], path = paths[stair];
    let direction;
    if (path) {
      const edge = start ? sub(path[0], path[1]) : sub(path.at(-1), path.at(-2));
      direction = unit([edge[0], 0, edge[2]]);
    } else {
      const angle = start ? 4 * Math.PI / 3 : -Math.PI / 3, k = start ? -1 : 1;
      direction = [k * Math.sin(angle), 0, -k * Math.cos(angle)];
    }
    const a = [p[0], 0, p[2]], b = add(a, scale(direction, 1.32));
    const w = stair === 0 ? 1.76 : stair === 4 || stair === 7 ? 1.65 : 1.44;
    panel(a, b, w, .30);
    const s = direction[0] === 0 ? 0 : Math.sign(direction[0]);
    const x = b[0] + s * .32, z = b[2], wing = p[0] < 0 ? leftEnds[i] : rightEnds[i];
    if (z > wing - .2) rect(x - .67, x + .67, wing - .24, z + .14, 0, .28);
    if (Math.abs(direction[0]) > .45) roundDeck(b[0], b[2], 0, .72, .28, 12);
  }
  const upperPaths = [
    [[-4.1, 0, .65], [-4.1, 3.28, 6.65], [-7.55, 3.28, 6.65], [-7.55, 6.9, 2.82]],
    [[-5.8, 0, .52], [-3.02, 0, 1.56], [5.8, 6.9, 3.87]],
    [[-5.6, 0, .92], [-.4, 3.52, 4.66], [1.05, 3.52, 4.66], [5.75, 6.9, 3.87]],
    [[5.12, 0, -.35], [5.12, 3.53, 7.75], [7.65, 3.53, 7.75], [7.65, 6.9, 3.55]],
    [[-5.6, 0, 1.3], [-.73, 2.75, 4.15], [1.5, 2.75, 4.15], [6.0, 6.9, 1.9]],
    [[-4.75, 0, -.60], [-4.75, 3.51, 7.03], [-7.94, 3.51, 7.03], [-7.94, 6.9, 1.95]],
    [[6.57, 0, .1], [6.57, 3.14, 5.94], [8.22, 3.14, 5.94], [8.22, 6.9, 1.85]],
    [[-5.72, 0, 1.0], [-3.2, 0, 1.13], [5.8, 6.9, 3.85]],
    [[6.85, 0, -.45], [6.85, 3.55, 7.05], [3.75, 3.55, 7.05], [-5.9, 6.9, 3.17]],
  ];
  function upperLanding(i) {
    const path = upperPaths[i],
      end = path.at(-1),
      penult = path.at(-2),
      d = unit([end[0] - penult[0], 0, end[2] - penult[2]]);
    const start = [end[0], 0, end[2]], finish = add(start, scale(d, 1.4)), w = 1.53;
    panel(start, finish, w, .30);
    const x = finish[0] + Math.sign(d[0]) * .24,
      z = finish[2],
      t = x < 0 ? leftEnds[i + 1] : rightEnds[i + 1];
    if (z > t - .2) rect(x - .7, x + .7, t - .2, z + .23, 0, .3);
    const [l, li, ri, r] = wings[i + 1];
    const onWing = Math.max(x < 0 ? l + .6 : ri + .6, Math.min(x, x < 0 ? li - .6 : r - .6));
    rect(
      Math.min(x, onWing) - .71,
      Math.max(x, onWing) + .71,
      Math.min(t, z) - .48,
      Math.min(t, z) + .18,
      0,
      .31,
    );
  }
  function upperGallery(i) {
    const h = baseRise[i], arrival = endpoints(i)[1], side = Math.sign(arrival[0]), original = yBase;
    yBase += h;
    part("Upper gallery and stair");
    const outer = side < 0 ? wings[i][0] : wings[i][3], mouth = i === 5 ? 3.5 : 2.9;
    const inward = side * (i === 1 || i === 4 ? 2.25 : 3.7);
    const left = Math.min(outer, inward), right = Math.max(outer, inward);
    rect(left, right, -4.65, mouth, 0, .36);
    dock(i, i, false);
    if (i === 1 || i === 4) {
      balcony(
        inward,
        -1.13,
        0,
        1.68,
        side > 0 ? Math.PI * .5 : -Math.PI * .5,
        side > 0 ? Math.PI * 1.5 : Math.PI * .5,
      );
    }
    if (i !== 3 && i !== 7) rect(-6.55, 6.52, -4.73, -2.58, 0, .32);
    if (i === 3 || i === 7) flat([side * 5.75, 0, -3.4], [-side * 5.6, 0, -1.86], 1.36);
    for (const x of [-6.2, 6.15]) buttress(x, -4.22, 0, 6.9, .29);
    const wx = -side * 5.82;
    turnAround(wx, -2.94, side * Math.PI / 2, () => bay(0, 0, 0, 3.8, 6.89, 2.3, 3.53, .49));
    if (i === 0 || i === 2 || i === 5 || i === 7) {
      const x = side * 5.47;
      for (const z of [-3.39, .6]) bay(x, z, 0, 3.26, 4.86, 2.35, 2.46, .47, i === 2 ? .6 : 0);
      rect(x - 1.72, x + 1.72, -3.58, .83, 4.9, .21);
      for (const t of [-1, 1]) column(x + t * 1.43, -3.24, 4.9, 2.0, .18);
    }
    if ([1, 2, 7].includes(i)) {
      const sx = upperPaths[i][0][0], sz = upperPaths[i][0][2];
      rect(sx - .84, sx + .84, -3.7, sz + .22, 0, .31);
    }
    const arcades = [
      [-1.05, 8.2, 5.7, 2.2, 5.67],
      [-2.2, 6.52, 4.07, 2.26, 5.28],
      [.42, 10.30, 6.2, 2.27, 6.29],
      [5.27, 4.2, 2.3, 3.4, 6.05],
      [1.1, 7.9, 5.03, 2, 5.38],
      [-3.83, 6.32, 3.6, 2.81, 5.79],
      [.92, 6.9, 4.6, 2.4, 6.16],
      [2.87, 7.83, 5.35, 2.2, 6.14],
      [-3.54, 6.2, 4.1, 2.38, 5.65],
    ];
    const [ax, aw, ao, ay, ah] = arcades[i];
    bay(ax, -4.93, 0, aw, ah, ao, ay, .52);
    if (i < 8) {
      if (i % 3 === 0) {
        stackRun(left + .24, right - .25, -3.91, 0, 2.71);
        desk(side * 6.05, -2.47, 0, 1.77);
      } else if (i % 3 === 1) {
        bookshelf(side * 6.65, -1.14, 0, 2.12, 2.84, true, side * Math.PI / 2);
        desk(side * 5.55, -1.49, 0);
      } else {
        stackRun(left + .24, right - .25, -4.03, 0, 3.14);
        finial(side * 6.78, .32, 0, 1.74);
      }
    } else {
      stackRun(left + .12, right - .18, -4.08, 0, 2.75, false);
      for (let k = 0; k < 4; k++) box(side * 5.68, .08 + .14 * k, -1.37, 2.24, .12, .74);
    }
    if (i === 1) {
      const cx = -4.15;
      roundDeck(cx, -2.83, 0, 2.05, .32, 12);
      for (let j = 0; j < 6; j++) {
        const a = tau * j / 6;
        column(cx + 1.77 * Math.cos(a), -2.83 + 1.77 * Math.sin(a), 0, 2.77, .12);
      }
      prism([cx, 2.74, -2.83], [cx, 3.98, -2.83], 2.04, 12, .33);
    }
    if (i === 4) {
      for (const x of [-2.8, -.5, 1.8]) pierArch(x, -3.15, 0, .90, 1.83, .22, .34);
    }
    if (i === 6) {
      const xx = 1.23, z = -3.62;
      for (const [dx, r, dy] of [[0, 1.02, 2.26], [1.46, .56, 3.16], [-1.35, .61, 1.49]]) {
        ring(xx + dx, dy, z, r, r, .14, .25, 22);
        for (let j = 0; j < 8; j++) {
          const a = tau * j / 8;
          prism([xx + dx, dy, z], [xx + dx + r * Math.cos(a), dy + r * Math.sin(a), z], .073, 6);
        }
      }
    }
    const upper = upperPaths[i], walked = [upper[0]];
    for (let j = 1; j < upper.length; j++) {
      const a = upper[j - 1], b = upper[j], d = unit([b[0] - a[0], 0, b[2] - a[2]]), w = 1.48;
      if (Math.abs(a[1] - b[1]) < .001) {
        flat(a, b, w, false);
        walked.push(b);
      } else {
        const allowance = (one, two) => {
          const e = unit([two[0] - one[0], 0, two[2] - one[2]]);
          return .08 + w * .51 * Math.abs(e[0] * d[2] - e[2] * d[0]);
        };
        const start = j === 1 ? a : add(a, scale(d, allowance(upper[j - 2], a)));
        const end = j === upper.length - 1 ? b : add(b, scale(d, -allowance(b, upper[j + 1])));
        flight(start, end, w);
        if (j !== 1) {
          flat(a, start, w, false);
          walked.push(start);
        }
        walked.push(end);
        if (j !== upper.length - 1) {
          flat(end, b, w, false);
          walked.push(b);
        }
      }
    }
    routes.push({ year: 2018 + i, upper: true, path: walked.map((p) => add(p, [0, h, 0])) });
    yBase = original;
  }
  function shell(i) {
    const [l, li, ri, r] = wings[i], lt = leftEnds[i], rt = rightEnds[i], h = i === 9 ? 4.3 : baseRise[i];
    const rear = [-1.45, -2.05, -2.2, -2, -1.65, -1.9, -2.55, -1.85, -2.2, -2.05][i];
    rect(l, r, -5.0, rear, 0, .49);
    rect(l, li, rear, lt, 0, .41);
    rect(ri, r, rear, rt, 0, .41);
    if (i) upperLanding(i - 1);
    if (i < 9) dock(i, i, true);
    if (i < 9) {
      for (const x of [-6.2, 6.15]) buttress(x, -4.22, 0, h, .32);
      if (i % 3 !== 1) {
        const xx = i % 2 ? 6.8 : -6.7;
        column(xx, .05, 0, h, .22);
      }
    }
    if (i === 0) {
      slab([[-8.1, -5.3], [-8.1, 4.3], [-6.2, 6.1], [4.3, 6.1], [7.8, 4.2], [7.8, -5.3]], 0, .92);
      for (let k = 0; k < 3; k++) {
        rect(-8.30 + k * .15, 8.05 - k * .12, -5.55 + k * .12, 6.35 - k * .14, -.84 + k * .22, .22);
      }
    }
  }
  function architecturalFloor(i) {
    switch (i) {
      case 0: {
        pierArch(-1.15, -.48, 0, 3.72, 2.05, .76, 1.23);
        pierArch(-1.15, -2.83, 0, 3.72, 2.05, .52, .66);
        for (const x of [-6.55, 4.7]) pierArch(x, .38, 0, 1.19, 2.42, .35, .63);
        stackRun(-6.8, 6.6, -4.56, 0, 3.15);
        desk(-3.2, 1, 0);
        desk(3.1, .42, 0);
        const xs = [-5.75, -4.65, -3.55, -2.45, -1.35, -.25, .85, 1.95, 3.05];
        for (const x of xs) {
          const rise = Math.sqrt(Math.max(0, 3.72 ** 2 - (x + 1.15) ** 2));
          if (rise > 0) prism([x, 2.05 + rise, -.55], [x, 2.05 + rise, -2.7], .09, 7);
        }
        break;
      }
      case 1: {
        const cx = -3.7, cz = -1.22;
        roundDeck(cx, cz, .18, 3.55, .33);
        roundDeck(cx, cz, 3.42, 3.52, .29);
        for (let k = 0; k < 8; k++) {
          const a = k * tau / 8;
          column(cx + 3.15 * Math.cos(a), cz + 3.15 * Math.sin(a), .18, 3.1, .215);
        }
        for (let k = 0; k < 8; k++) {
          const a = k * tau / 8, b = (k + 1) * tau / 8;
          const p = (q) => [cx + 3.32 * Math.cos(q), 3.42, cz + 3.32 * Math.sin(q)];
          if (k !== 0) rail(p(a), p(b), 1, .8);
        }
        flat([-.35, 3.42, -1.2], [3.8, 3.42, -1.5], 1.35);
        flight([5.2, 0, 1.7], [3.8, 3.42, -2.65], 1.2);
        rect(3.05, 4.55, -2.9, -1.2, 3.42, .26);
        post(cx, cz, 3.42, .5, .38);
        const cy = 5.08;
        for (const tilt of [0, .97, 2.02]) {
          const coords = (a) => [
            cx + 1.39 * Math.cos(a) * Math.cos(tilt),
            cy + 1.39 * Math.sin(a),
            cz + 1.39 * Math.cos(a) * Math.sin(tilt),
          ];
          for (let j = 0; j < 28; j++) prism(coords(tau * j / 28), coords(tau * (j + 1) / 28), .07, 6);
        }
        prism([cx - .87, cy - 1.28, cz], [cx + .87, cy + 1.28, cz], .085, 8);
        for (let k = 0; k < 5; k++) {
          const a = Math.PI * (1.05 + k * .19);
          bookshelf(
            cx + 2.75 * Math.cos(a),
            cz + 2.75 * Math.sin(a),
            .18,
            1.4,
            2.15,
            true,
            Math.PI * 1.5 - a,
          );
        }
        stackRun(2.6, 6.9, -4.55, 0, 3.35);
        break;
      }
      case 2: {
        mainArcade(0, -.24, [-4.95, -1.75, 1.45, 4.65], 1.36, 2.4);
        mainArcade(0, -3.65, [-4.95, -1.75, 1.45, 4.65], 1.36, 2.4);
        rect(-6.68, 6.4, -4.03, -.01, 4.13, .32);
        for (const x of [-6.42, -3.35, -.15, 3.05, 6.17]) column(x, -3.6, 4.13, 3.35, .15);
        stackRun(-6.2, 5.8, -3.86, 4.13, 2.25);
        flat([-6.1, 4.13, -.55], [-6.45, 4.13, 1.66], 1.38);
        flight([-.35, 0, 1.35], [-6.45, 4.13, 1.58], 1.3);
        rect(-.95, 2, -2.6, 1.95, 0, .28);
        desk(4.85, .53, 0);
        rail([-5.65, 4.13, -.06], [5.9, 4.13, -.06], 1.7);
        break;
      }
      case 3: {
        for (const x of [-5.62, 5.83]) {
          pierArch(x, -.4, 0, 1.22, 3.24, .34, .72);
          pierArch(x, -3.28, 0, 1.22, 3.24, .3, .65);
          rect(x - 1.6, x + 1.6, -3.6, -.05, 4.91, .25);
          stackRun(x - 1.45, x + 1.45, -3.25, 4.91, 1.75);
        }
        for (const z of [-1.45, -2.8]) {
          for (let j = 0; j < 14; j++) {
            const p = (k) => {
              const t = k / 14;
              return [-5.55 + t * 11.3, 5.40 + 1.8 * (2 * t - 1) ** 2, z];
            };
            prism(p(j), p(j + 1), .06, 8);
            if (j % 2 === 1) prism(p(j), [p(j)[0], 4.97, z], .034, 6);
          }
          for (const x of [-5.55, 5.75]) prism([x, 4.91, z], [x, 7.3, z], .14, 8);
        }
        flat([-5.65, 4.93, -2.12], [5.87, 4.93, -2.12], 1.5);
        flat([-5.7, 3.0, 8.1], [-5.7, 3.0, 8.94], 1.2, false);
        flat([-5.7, 3.0, 8.94], [-7.62, 3.0, 8.94], 1.2, false);
        flight([-7.62, 3.0, 8.94], [-7.62, 4.93, 4.5], 1.14);
        flat([-7.62, 4.93, 4.5], [-6.25, 4.93, -.1], 1.12);
        stackRun(-7, 3.6, -4.5, 0, 2.65);
        break;
      }
      case 4: {
        const cx = .55, cz = -.19;
        for (let k = 0; k < 6; k++) {
          annulus(cx, cz, k * .42, 1.23 + k * .56, 1.79 + k * .56, Math.PI * .90, Math.PI * 2.10, .44, 25);
        }
        roundDeck(cx, cz, 0, 1.55, .28);
        box(cx, .66, cz, .25, 1.3, .27);
        panel([cx - .54, 1.28, cz + .2], [cx + .54, 1.28, cz + .2], .75, .10);
        const a0 = Math.PI * 1.01, a1 = Math.PI * 1.99;
        for (let k = 0; k < 7; k++) {
          const a = a0 + (a1 - a0) * k / 6;
          const x = cx + 4.83 * Math.cos(a), z = cz + 4.83 * Math.sin(a);
          bookshelf(x, z, 2.11, 1.93, 2.5, true, 1.5 * Math.PI - a);
        }
        flat([1.2, 0, 2.32], [5.4, 0, 2.18], 1.65);
        flat([1.2, 0, 2.32], [.7, 0, 1.1], 1.65, false);
        pierArch(-5.68, -1.5, 0, 1.06, 3.45, .31, .47);
        rect(3.91, 7.47, 1.7, 2.76, 0, .35);
        bay(5.66, 2.37, 0, 3.22, 4.92, 2.06, 2.80, .46);
        break;
      }
      case 5: {
        const cx = 1.6, cz = -1.84;
        for (let k = 0; k < 7; k++) {
          const a = Math.PI * .91 + k * Math.PI * .19, rr = 3.15;
          bookshelf(cx + rr * Math.cos(a), cz + rr * Math.sin(a), 0, 1.72, 4.15, true, 1.5 * Math.PI - a);
        }
        annulus(cx, cz, 3.98, 2.34, 3.89, Math.PI * .86, Math.PI * 2.16, .28, 28);
        for (let k = 0; k < 12; k++) {
          const a = Math.PI * .86 + k * Math.PI * 1.3 / 12, b = a + Math.PI * 1.3 / 12;
          const p = (t) => [cx + 2.34 * Math.cos(t), 3.98, cz + 2.34 * Math.sin(t)];
          rail(p(a), p(b), 1.7, .69);
        }
        for (let k = 0; k < 6; k++) {
          const a = Math.PI * (1.01 + k * .185);
          bookshelf(
            cx + 3.45 * Math.cos(a),
            cz + 3.45 * Math.sin(a),
            3.98,
            1.64,
            2.35,
            true,
            1.5 * Math.PI - a,
          );
        }
        flat([-5.5, 3.98, 1.94], [-1.4, 3.98, -.50], 1.4);
        flight([-6.5, 0, -3.68], [-5.5, 3.98, 1.94], 1.45);
        rect(-.65, 4.1, -3.6, .58, 0, .37);
        desk(1.65, -.95, 0);
        pierArch(-5.8, -2.52, 0, 1.32, 2.36, .33, .55);
        break;
      }
      case 6: {
        const cx = .98;
        for (const x of [cx - 2.55, cx + 2.55]) {
          buttress(x, -2.68, 0, 6.53, .38);
          prism([x, 5.85, -2.66], [cx, 6.9, -2.66], .15, 8);
        }
        wheel(cx, 4.63, -2.90, 2.16);
        for (const [xx, hh] of [[-1.08, 1.02], [-.66, 1.55], [3.14, .88]]) {
          prism([xx, 5.4, -3.03], [xx, hh, -3.03], .035, 6);
          post(xx, -3.03, hh - .62, .62, .16, 10);
        }
        rect(-2.3, 4.3, -4.25, -1.6, 0, .39);
        rect(-2.5, 4.8, -4.28, -1.95, 2.35, .27);
        flight([5.5, 0, 1.45], [4.53, 2.35, -2.12], 1.22);
        stackRun(-7.18, -2.5, -4.52, 0, 4.2);
        stackRun(3.96, 7.1, -4.53, 0, 3.85);
        desk(-5.55, -.8, 0);
        break;
      }
      case 7: {
        const cx = -1.18, cz = -1.82;
        roundDeck(cx, cz, .24, 2.75, .39, 8);
        roundDeck(cx, cz, 4.43, 2.82, .29, 8);
        for (let k = 0; k < 8; k++) {
          const a = Math.PI / 8 + k * tau / 8;
          column(cx + 2.42 * Math.cos(a), cz + 2.42 * Math.sin(a), .24, 4.05, .17);
        }
        for (let k = 0; k < 8; k++) {
          const a = Math.PI / 8 + k * tau / 8, b = a + tau / 8;
          const p = (t, rr, yy) => [cx + rr * Math.cos(t), yy, cz + rr * Math.sin(t)];
          prism(p(a, 2.6, 4.45), p(a, 1.14, 6.46), .10, 8);
          prism(p(a, 1.14, 6.46), p(b, 1.14, 6.46), .1, 8);
          if (k !== 3) rail(p(a, 2.63, 4.44), p(b, 2.63, 4.44), 1.5, .66);
        }
        finial(cx, cz, 4.43, 1.73);
        flat([-6.15, 4.43, 1.1], [-3.55, 4.43, -1.04], 1.32);
        flight([-6.2, 0, -4.53], [-6.15, 4.43, 1.1], 1.34);
        flat([-5.5, 0, -.65], [-2.8, .24, -1.15], 1.7, false);
        for (const x of [-6.93, 6.89]) {
          post(x, 1.30, 0, .23, .36, 8);
          post(x, 1.30, .23, 1.17, .15, 8);
          prism([x, 1.40, 1.3], [x, 1.64, 1.3], .18, 6, .42);
          for (let c = 0; c < 6; c++) {
            const a = tau * c / 6;
            post(x + .37 * Math.cos(a), 1.30 + .37 * Math.sin(a), 1.63, .63, .043, 6);
          }
          prism([x, 2.26, 1.3], [x, 2.56, 1.3], .46, 6, .06);
          stackRun(x - 1.04, x + 1.04, -4.45, 0, 3.1);
        }
        desk(5.55, -1.05, 0);
        break;
      }
      case 8: {
        for (const z of [-3.8, -.76]) {
          pierArch(-3.7, z, 0, 2.5, 2.66, .32, .44);
          for (const x of [1.05, 4.03, 7.0]) column(x, z, 0, 4.95, .21);
          box(4.02, 5, z, 6.48, .36, .47);
        }
        stackRun(-7.07, -1.15, -4.49, 0, 2.68, false);
        bookshelf(5.78, -3.65, 0, 2.42, 2.40, false);
        bookshelf(5.72, -2.52, 0, 2.46, 2.43, false);
        for (let i = 0; i < 4; i++) box(3.0, .12 + .14 * i, -3.73, 2.25, .13, .52);
        break;
      }
      case 9: {
        const poles = [[-6.3, -4], [-1.9, -4], [2.3, -4], [6.45, -4], [-6.3, .65], [-1.9, .65], [6.45, .65]];
        for (const [x, z] of poles) {
          const h = x > 6 ? 5.5 : x < 0 ? 4.55 : 4.0;
          post(x, z, 0, h, .12, 8);
        }
        for (const h of [1.85, 3.95]) {
          for (
            const [a, b] of [
              [[-6.3, -4], [6.45, -4]],
              [[-6.3, .65], [-1.9, .65]],
              [[-6.3, -4], [-6.3, .65]],
              [[6.45, -4], [6.45, .65]],
            ]
          ) {
            prism([a[0], h, a[1]], [b[0], h, b[1]], .095, 8);
          }
        }
        for (const x of [-6.3, 6.45]) {
          prism([x, 0, -4], [x, 3.94, .65], .087, 8);
          prism([x, 0, .65], [x, 3.94, -4], .087, 8);
        }
        for (let k = 0; k < 7; k++) box(-5.65, 0.31 + k * .33, -2.92 + k * .085, .72, .065, .09);
        for (const dx of [-.40, .40]) prism([-5.65 + dx, 0, -3.0], [-5.65 + dx, 2.43, -2.37], .075, 8);
        for (let j = 0; j < 3; j++) lattice([-6.3 + 4.25 * j, .25, -4], [-2.05 + 4.25 * j, .25, -4], 3.68);
        lattice([-6.3, .2, .65], [-1.9, .2, .65], 3.72);
        for (let k = 0; k < 4; k++) box(-3.84, 2.01, -3.82 + k * .3, 5.56, .16, .27);
        for (let k = 0; k < 3; k++) box(5.98, 3.99, -2.0 + k * .28, 1.9, .15, .24);
        for (
          const [x, z, h] of [[-6.3, -4, 8.5], [-1.9, -4, 8.5], [2.3, -4, 10.6], [6.45, -4, 10.6], [
            -6.3,
            .65,
            8.5,
          ], [6.45, .65, 9.8]]
        ) {
          post(x, z, 3.9, h - 3.9, .105, 8);
        }
        for (const h of [6.0, 8.2]) {
          prism([-6.3, h, -4], [6.45, h, -4], .095, 8);
          prism([-6.3, h, -4], [-6.3, h, .65], .085, 8);
          prism([6.45, h, -4], [6.45, h, .65], .085, 8);
        }
        lattice([-6.3, 4.05, -4], [-1.9, 4.05, -4], 4.04);
        lattice([2.3, 4.05, -4], [6.45, 4.05, -4], 4.04);
        for (let j = 0; j < 6; j++) box(.65, 6.10, -4.32 + j * .23, 11.75, .14, .20);
        for (let j = 0; j < 5; j++) box(4.52, 5.38, -3.50 + j * .73, 3.96, .21, .67);
        prism([2.62, 3.16, -.55], [4.55, 5.32, -.25], .16, 8);
        prism([6.45, 3.16, -.55], [4.55, 5.32, -.25], .16, 8);
        yBase += 5.4;
        const mast = [4.58, 0, -.25];
        post(mast[0], mast[2], 0, 6.05, .23, 12);
        const a = [1.0, 4.9, -.25], b = [8.48, 6.45, .54];
        lattice(a, b, .49);
        prism([4.58, 2.45, -.25], b, .14, 8);
        prism([4.58, 5.95, -.25], a, .09, 8);
        prism([8.4, 6.44, .54], [8.4, 2.03, .54], .033, 6);
        for (const s of [-1, 1]) prism([8.4, 2.11, .54], [8.4 + s * .62, 1.35, .54], .036, 6);
        box(8.4, 1.22, .54, 1.52, .22, .81);
        for (let j = 0; j < 3; j++) box(8.40, 1.38 + .12 * j, .54, 1.31 - j * .13, .10, .59);
        yBase -= 5.4;
        break;
      }
    }
  }
  function turnAround(x, z, angle, fn) {
    const start = group.vertices.length;
    fn();
    const co = Math.cos(angle), si = Math.sin(angle);
    for (let j = start; j < group.vertices.length; j += 3) {
      const v = group.vertices, n = group.normals, xx = v[j], zz = v[j + 2], ax = n[j], az = n[j + 2];
      v[j] = x + co * xx + si * zz;
      v[j + 2] = z - si * xx + co * zz;
      n[j] = co * ax + si * az;
      n[j + 2] = -si * ax + co * az;
    }
  }
  function bay(x, z, y, width, height, opening, spring, depth = .48, pointed = 0) {
    const r = opening / 2, pier = (width - opening) / 2;
    if (pier <= 0 || spring + r + pointed >= height) throw Error("Invalid masonry bay");
    for (const s of [-1, 1]) box(x + s * (r + pier / 2), y + height / 2, z, pier, height, depth);
    for (let j = 0; j < 22; j++) {
      const pt = (k) => {
        const t = k * Math.PI / 22;
        return [x + r * Math.cos(t), y + spring + r * Math.sin(t) + pointed * (1 - Math.abs(Math.cos(t)))];
      };
      const [a, ah] = pt(j), [b, bh] = pt(j + 1);
      const face = (d) => [[a, ah, z + d], [b, bh, z + d], [b, y + height, z + d], [a, y + height, z + d]];
      solid(face(-depth / 2), face(depth / 2));
    }
    box(x, y + height - .03, z, width + .09, .15, depth + .12);
  }
  function shellDetails(i) {
    if (i === 9) return;
    const h = baseRise[i];
    const [a, , , b] = wings[i];
    const back = -4.97;
    const bays = [
      [[-5.65, 3.9, 2.1, 2.9, 4.85], [-.68, 6.04, 4.45, 2, 6.6], [4.95, 5.18, 3.36, 2.1, 5.7]],
      [[-5.73, 3.88, 2.15, 2.6, 5.22], [-2.12, 3.34, 1.72, 2.25, 4.3], [4.83, 5.66, 3.36, 3.12, 6.4]],
      [[-5.7, 3.8, 2.05, 2.8, 5.0], [-1.7, 4.2, 2.88, 3.24, 6.06], [3.48, 6.16, 4.23, 2.74, 6.14]],
      [[-5.7, 3.4, 1.88, 3.85, 6.1], [5.68, 3.73, 2.18, 3.65, 6.22]],
      [[-5.80, 3.65, 1.78, 3.55, 5.87], [.85, 8.25, 5.35, 2, 5.75], [6.34, 2.73, 1.44, 3.3, 5.5]],
      [[-5.84, 3.8, 2.15, 3.02, 5.52], [1.75, 7.5, 4.68, 3.02, 6.52]],
      [[-5.6, 4, 2.01, 3.04, 5.72], [.98, 6.65, 4.45, 2.75, 6.62], [6.0, 3.25, 1.82, 3.14, 5.5]],
      [[-4.5, 5.8, 3.7, 3.48, 6.15], [3.84, 6.5, 3.9, 2.4, 5.68]],
      [[-4.35, 5.9, 4.36, 2.28, 5.22]],
    ];
    for (const [x, w, opening, spring, height] of bays[i]) {
      bay(x, back, 0, w, height, opening, spring, .58, i === 2 ? .35 : 0);
    }
    const wallSide = i === 2 || i === 5 || i === 6 ? 1 : -1;
    const edge = wallSide < 0 ? a : b;
    turnAround(edge + .16 * (-wallSide), -1.99, wallSide * Math.PI / 2, () => {
      if (i === 8) {
        bay(0, 0, 0, 5.25, 5.3, 3.7, 2.58, .39);
        return;
      }
      if (i === 0 || i === 4 || i === 6) {
        bay(0, 0, 0, 5.7, h, 2.96, 2.9, .49, .42);
        return;
      }
      for (const xx of [-1.41, 1.41]) bay(xx, 0, 0, 2.82, i === 7 ? 5.3 : h, 1.77, 2.58, .43);
    });
    for (const xx of [-5.77, 5.8]) {
      const inset = xx < 0 ? 1 : -1, deep = i % 3 === 0 ? 1.16 : .87;
      if (!(i === 8 && xx > 0)) {
        turnAround(xx, -2.74, Math.PI / 2, () => bay(0, 0, -.02, 4.36, h, 2.76, h - 2.33, .49));
        const target = xx < 0 ? leftEnds[i + 1] : rightEnds[i + 1];
        const a1 = [xx, h - .46, -.46], b1 = [xx, h - .46, target - .2], c1 = [xx, h - 2.05, -.46];
        const face = (k) => [a1, b1, c1].map((p) => add(p, [k, 0, 0]));
        solid(face(-.23), face(.23));
        box(xx + inset * .28, h - .27, (target - .65) / 2, deep, .42, target + .52);
      }
    }
    if (i === 0) {
      for (const x of [-5.92, 5.83]) {
        buttress(x, 2.32, 0, 3.24, .44);
        box(x, 3.20, 2.32, 1.27, .19, 1.05);
      }
    }
    if (i === 3) {
      for (const x of [-5.62, 5.83]) bay(x, -.68, 0, 3.52, 5.13, 2.38, 2.98, .68, .18);
    }
    if (i === 4) {
      for (let k = 0; k < 7; k++) {
        const a = .94 * Math.PI + k * Math.PI * .185,
          x = .55 + 4.94 * Math.cos(a),
          z = -.19 + 4.94 * Math.sin(a);
        turnAround(x, z, 1.5 * Math.PI - a, () => bay(0, -.35, 1.69, 2.53, 3.92, 1.49, 1.62, .35));
      }
    }
    if (i === 5) {
      for (const x of [-5.94, 5.58]) bay(x, -1.93, 0, 2.99, 5.68, 1.70, 3.03, .42, .64);
    }
    if (i === 6) {
      bay(.98, -3.07, 0, 6.16, 6.94, 4.12, 3.82, .36);
      for (let k = 0; k < 32; k++) {
        const a = k * tau / 32;
        prism(
          [.98 + 2.12 * Math.cos(a), 4.63 + 2.12 * Math.sin(a), -2.9],
          [.98 + 2.30 * Math.cos(a), 4.63 + 2.30 * Math.sin(a), -2.9],
          .092,
          5,
        );
      }
    }
  }
  const digits = {
    "0": "M.52 .06 C.04 -.02 .03 .91 .46 .96 C.93 1.01 .98 .12 .52 .06",
    "1": "M.16 .72 L.44 .94 L.44 .08 M.15 .07 L.72 .07",
    "2": "M.09 .73 C.19 1.03 .78 1.08 .78 .73 C.79 .49 .37 .32 .10 .08 L.83 .08",
    "3":
      "M.10 .78 C.29 1.04 .78 .99 .76 .75 C.75 .59 .52 .53 .37 .52 C.96 .55 .94 .01 .45 .05 C.27 .05 .14 .13 .09 .21",
    "4": "M.67 .08 L.67 .96 L.08 .36 L.87 .36",
    "5": "M.74 .93 L.21 .93 L.16 .54 C.49 .70 .83 .51 .80 .31 C.78 -.01 .26 -.02 .10 .20",
    "6": "M.73 .93 C.12 .90 -.06 .16 .32 .07 C.81 -.06 .96 .53 .53 .57 C.32 .59 .16 .46 .15 .34",
    "7": "M.08 .91 L.83 .91 C.62 .65 .36 .30 .31 .07",
    "8":
      "M.44 .51 C.90 .61 .86 .95 .47 .96 C.05 .97 .04 .63 .44 .51 C1.02 .35 .83 .03 .45 .05 C.01 .07 .01 .38 .44 .51",
    "9": "M.20 .07 C.80 .12 .97 .85 .58 .95 C.10 1.08 -.02 .51 .39 .46 C.58 .43 .72 .55 .78 .65",
  };
  function plaque(year, x, z, y) {
    const w = 3.1, h = 1.26, sz = .76;

    box(x, y, z - .25, w, h, .22);
    box(x, y + h * .5, z - .12, w + .14, .12, .32);
    box(x, y - h * .5, z - .11, w + .12, .13, .33);
    for (const k of [-1, 1]) box(x + k * (w / 2 - .04), y, z - .09, .092, h, .19);
    for (const [idx, digit] of [...String(year)].entries()) {
      const commands = digits[digit].match(/[MLC]|-?(?:\d*\.)?\d+/g);
      let p, last;
      const point = () => [
        x - 1.22 + (idx * .77 + Number(commands.shift())) * sz,
        y - .37 + Number(commands.shift()) * sz,
        z + .015,
      ];
      while (commands.length) {
        const op = commands.shift();
        if (op === "M") {
          p = point();
          continue;
        }
        if (op === "L") {
          last = point();
          prism(p, last, .057, 7);
          p = last;
          continue;
        }
        const a = point(), b = point(), c = point(), start = p;
        for (let j = 1; j <= 9; j++) {
          const t = j / 9, s = 1 - t;
          last = start.map((v, k) =>
            s * s * s * v + 3 * s * s * t * a[k] + 3 * s * t * t * b[k] + t * t * t * c[k]
          );
          prism(p, last, .057, 7);
          p = last;
        }
      }
    }
  }
  for (let i = 0; i < 10; i++) {
    floor = i;
    yBase = levels[i];
    part("Masonry and landings");
    shell(i);
    part("Bearing walls and window bays");
    shellDetails(i);
    part(names[i]);
    architecturalFloor(i);
    part("Year inscription");
    const signs = [
      [-1.15, .19, 6.08],
      [-3.68, 2.45, 3.38],
      [-5.1, 8.48, 2.40],
      [-6.60, 9.61, 2.62],
      [5.65, 2.68, 4.63],
      [-1.32, 7.36, 3.00],
      [.98, -2.14, 1.34],
      [-2.83, 9.03, 3.32],
      [4.07, -.43, 5.02],
      [-4.08, .78, 3.92],
    ];
    const [sx, sz, sy] = signs[i];
    plaque(2018 + i, sx, sz, sy);
    if (i === 9) continue;
    part("Stair to " + (2019 + i));
    const h = baseRise[i];
    if (paths[i]) {
      const path = paths[i];
      const w = i === 0 ? 1.76 : i === 7 ? 1.65 : 1.44;
      const walked = [path[0]];
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1], b = path[j], d = unit([b[0] - a[0], 0, b[2] - a[2]]);
        if (Math.abs(b[1] - a[1]) < .001) {
          flat(a, b, w, false);
          walked.push(b);
          const length = Math.hypot(...sub(a, b));
          if (length > 2.7) {
            const side = scale([-d[2], 0, d[0]], w * .47);
            for (const k of [-1, 1]) {
              rail(add(add(a, scale(d, .9)), scale(side, k)), add(add(b, scale(d, -.9)), scale(side, k)));
            }
          }
        } else {
          const allowance = (one, two) => {
            const e = unit([two[0] - one[0], 0, two[2] - one[2]]);
            return .08 + w * .51 * Math.abs(e[0] * d[2] - e[2] * d[0]);
          };
          const start = j === 1 ? a : add(a, scale(d, allowance(path[j - 2], a)));
          const end = j === path.length - 1 ? b : add(b, scale(d, -allowance(b, path[j + 1])));
          if (j !== 1) walked.push(start);
          walked.push(end);
          if (j !== path.length - 1) walked.push(b);
          flight(start, end, w);
          if (j !== 1) flat(a, start, w, false);
          if (j !== path.length - 1) flat(end, b, w, false);
        }
      }
      if (i === 0) { for (const x of [.83, -.47]) column(x, 5.35, 0, 3.06, .18); }
      if (i === 2 || i === 6 || i === 8) {
        const b = path[1], c = path[2];
        for (const p of [b, c]) {
          const base = [p[0], 0, p[2] - 1.85];
          prism(base, [p[0], p[1] - .25, p[2]], .13, 8);
          flat([p[0], 0, Math.min(2.3, p[2] - 2.15)], [p[0], 0, p[2] - 1.75], .48, false);
        }
      }
      if (i === 3 || i === 5) {
        const a = path[1], b = path[2];
        for (const k of [-1, 1]) lattice(add(a, [0, -.84, .68 * k]), add(b, [0, -.84, .68 * k]), .62);
      }
      routes.push({ year: 2018 + i, path: walked });
    } else {
      const { cx, cz, r } = spirals[i];
      helix(cx, cz, r, i === 4 ? 1.62 : 1.32, h, 4 * Math.PI / 3, -5 * Math.PI / 3);
      routes.push({ year: 2018 + i, center: [cx, cz], radius: r, rise: h });
    }
    upperGallery(i);
  }
  return { batches, routes };
}

function fitCamera(batches, yaw = .31, pitch = .195, distance = 375) {
  let normal = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  let right = unit(cross([0, 1, 0], normal)), up = cross(normal, right);
  const origin = [0, 69, 1], eye = add(origin, scale(normal, distance));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let iteration = 0; iteration < 4; iteration++) {
    x0 = y0 = Infinity;
    x1 = y1 = -Infinity;
    for (const batch of batches) {
      for (let k = 0; k < batch.vertices.length; k += 3) {
        const a = [
          batch.vertices[k] - eye[0],
          batch.vertices[k + 1] - eye[1],
          batch.vertices[k + 2] - eye[2],
        ];
        const d = -dot(a, normal), xx = dot(a, right) * distance / d, yy = dot(a, up) * distance / d;
        x0 = Math.min(xx, x0);
        x1 = Math.max(xx, x1);
        y0 = Math.min(yy, y0);
        y1 = Math.max(yy, y1);
      }
    }
    if (iteration < 3) {
      normal = unit(sub(scale(normal, distance), add(scale(right, (x0 + x1) / 2), scale(up, (y0 + y1) / 2))));
      right = unit(cross([0, 1, 0], normal));
      up = cross(normal, right);
    }
  }
  const xx = Math.max(-x0, x1) + .85, yy = Math.max(-y0, y1) + .85;
  return { normal, right, up, distance, eye, x0: -xx, x1: xx, y0: -yy, y1: yy };
}
function encodeGLB(batches, camera) {
  const json = {
    asset: { version: "2.0", generator: "LessWrong Annual Review architectural study" },
    scene: 0,
    scenes: [{ name: "Annual Review Library", nodes: [] }],
    nodes: [],
    meshes: [],
    cameras: [],
    materials: [{
      name: "Untextured clay",
      pbrMetallicRoughness: { baseColorFactor: [.75, .75, .75, 1], metallicFactor: 0, roughnessFactor: 1 },
    }],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  const chunks = [];
  let size = 0;
  function view(arr, type, code, target, min, max) {
    const arity = type === "VEC3" ? 3 : 1, viewId = json.bufferViews.length;
    json.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: arr.byteLength, target });
    chunks.push([size, new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)]);
    size = (size + arr.byteLength + 3) & ~3;
    return json.accessors.push({
      bufferView: viewId,
      componentType: code,
      count: arr.length / arity,
      type,
      min,
      max,
    }) - 1;
  }
  const floorNodes = levels.map((y, i) => {
    const id = json.nodes.push({
      name: (2018 + i) + " · " + names[i],
      translation: [0, y, 0],
      extras: { year: 2018 + i },
      children: [],
    }) - 1;
    json.scenes[0].nodes.push(id);
    return id;
  });
  for (const b of batches) {
    const index = [],
      pos = [],
      norm = [],
      keys = new Map(),
      min = [Infinity, Infinity, Infinity],
      max = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < b.vertices.length; k += 3) {
      const p = [b.vertices[k], b.vertices[k + 1] - levels[b.floor], b.vertices[k + 2]].map((n) =>
        Math.fround(Math.round(n * 1e5) / 1e5)
      );
      const n = b.normals.slice(k, k + 3).map((a) => Math.fround(Math.round(a * 1e6) / 1e6));
      const key = p.join(",") + "/" + n.join(",");
      let id = keys.get(key);
      if (id === undefined) {
        id = pos.length / 3;
        keys.set(key, id);
        pos.push(...p);
        norm.push(...n);
        for (let j = 0; j < 3; j++) {
          min[j] = Math.min(min[j], p[j]);
          max[j] = Math.max(max[j], p[j]);
        }
      }
      index.push(id);
    }
    const p = view(new Float32Array(pos), "VEC3", 5126, 34962, min, max);
    const n = view(new Float32Array(norm), "VEC3", 5126, 34962);
    const small = pos.length / 3 <= 65535,
      ix = view(
        small ? new Uint16Array(index) : new Uint32Array(index),
        "SCALAR",
        small ? 5123 : 5125,
        34963,
      );
    const mesh = json.meshes.push({
      name: b.name,
      primitives: [{ attributes: { POSITION: p, NORMAL: n }, indices: ix, material: 0 }],
    }) - 1;
    json.nodes[floorNodes[b.floor]].children.push(json.nodes.push({ name: b.name, mesh }) - 1);
  }
  const c = camera;
  json.cameras.push({
    name: "Homepage elevation",
    type: "perspective",
    perspective: { yfov: 2 * Math.atan(c.y1 / c.distance), aspectRatio: c.x1 / c.y1, znear: .1, zfar: 500 },
  });
  json.scenes[0].nodes.push(
    json.nodes.push({
      name: "Homepage elevation",
      camera: 0,
      matrix: [...c.right, 0, ...c.up, 0, ...c.normal, 0, ...c.eye, 1],
    }) - 1,
  );
  json.buffers.push({ byteLength: size });
  const string = JSON.stringify(json).replace(
    /[^\x00-\x7F]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
  );
  const padded = (string.length + 3) & ~3,
    offset = 28 + padded,
    bytes = new Uint8Array(offset + size),
    dv = new DataView(bytes.buffer);
  [0x46546c67, 2, bytes.length, padded, 0x4e4f534a].forEach((v, i) => dv.setUint32(i * 4, v, true));
  bytes.fill(32, 20, 20 + padded);
  for (let k = 0; k < string.length; k++) bytes[20 + k] = string.charCodeAt(k);
  dv.setUint32(20 + padded, size, true);
  dv.setUint32(24 + padded, 0x004e4942, true);
  for (const [at, buf] of chunks) bytes.set(buf, offset + at);
  return { bytes, json };
}
const { batches } = buildTower();
const camera = fitCamera(batches);
const { bytes } = encodeGLB(batches, camera);
writeFileSync(new URL("../../public/annual-review/2025/study/tower.glb", import.meta.url), bytes);
