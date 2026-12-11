// The Library's map: a treemap of the selection, drawn and animated imperatively (its cells glide between
// layouts and a card grows to fill the map when opened, which React's render cycle can't express well).
// The page around it (views, reading list) is React; they talk through AtlasCallbacks and the returned handle.
import type { LibraryData, LibraryViewGroup, LibraryViewItem } from '@/lib/library/libraryTypes';
import type { LibraryReadingListStage } from '@/lib/collections/libraryReadingListItems/constants';
import {
  AREAS, GROUPS, buildPool, fromViewItem, group, needsAllPosts, select, squarify, topicByKey,
  type AreaKey, type AtlasNode, type GroupKey, type Rect, type SortDir, type SortKey, type SourceKey,
} from '@/lib/library/libraryModel';

export interface AtlasViewState {
  sources: Set<SourceKey>
  group: GroupKey
  sort: SortKey
  dir: SortDir
  area: AreaKey
  /** The section opened in place (the Best of LessWrong's click on a section title), and how many pages its "more" has added. */
  expanded: string | null
  grow: number
}

export type ListStage = LibraryReadingListStage;

export interface ListEntryDraft {
  id: string
  kind: string
  title: string
  url: string
  minutes: number
  author: string | null
  img: string | null
  hue: string
}

export interface AtlasCallbacks {
  /** The reading list's stage for an item (by its list id), if it is on the list. */
  stageOf: (listId: string) => ListStage | undefined
  /** Whether the reader has read a post (their read statuses). */
  isPostRead: (postId: string) => boolean
  /** Whether a reader is signed in: only then is what they haven't read grey, as on the Best of LessWrong. */
  signedIn: () => boolean
  toggleList: (entry: ListEntryDraft, from: DOMRect | null) => void
  navigate: (url: string) => void
  /** A view with all posts in it, as the server lays it out: its groups with their first items. */
  loadView: (view: AtlasViewState) => Promise<LibraryViewGroup[]>
  /** More of a group's items in that view. */
  loadGroupItems: (view: AtlasViewState, groupId: string, offset: number, limit: number) => Promise<LibraryViewItem[]>
  onViewChange: (view: AtlasViewState, loading: boolean) => void
}

export interface AtlasElements {
  map: HTMLDivElement
  panel: HTMLElement
  crumbs: HTMLElement
  list: HTMLElement
}

/** A reading-list item's length and how much of it is read; `partOf`: the work a part (a post or chapter) is from. */
export interface ListInfo { partOf: { id: string, title: string } | null, posts: number, readPosts: number, minutes: number, readMinutes: number }

export interface AtlasMapHandle {
  apply: (changes: Partial<AtlasViewState> & { resetFocus?: boolean }) => Promise<void>
  /** After the reading list or the read statuses change: the + buttons and the read looks of the cells. */
  syncMarks: () => void
  /** What the page's pool knows of a reading-list item (null for posts it doesn't hold). */
  listInfo: (listId: string) => ListInfo | null
  destroy: () => void
}

/**
 * A Cloudinary picture as an unread card shows it: mostly grey and darkened (CSS's grayscale(.75) brightness(.6)), made
 * by Cloudinary, so no card needs a filter of its own (a hundred backdrop filters, recomputed on every frame of a move or
 * a hover, made the map stutter). Elsewhere: null, and the picture takes a CSS filter instead.
 */
const unreadArt = (url: string) => url.includes("/image/upload/")
  ? url.replace("/image/upload/", "/image/upload/e_saturation:-75/e_colorize:40,co_black/") : null;
const naturalSizes = new Map<string, { w: number, h: number } | "loading">();

// The + and ✓ of a card's reading-list button, drawn in its text colour.
const PLUS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 6.5v11M6.5 12h11"/></svg>`;
const CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 12.5l3.6 3.6 7.4-8.2"/></svg>`;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const hrs = (min: number) => min < 60 ? `${Math.round(min)} min` : min < 600 ? `${(min / 60).toFixed(1)} h` : `${Math.round(min / 60).toLocaleString("en")} h`;
const plural = (n: number, w: string) => `${n.toLocaleString("en")} ${w}${n === 1 ? "" : "s"}`;
const years = (it: AtlasNode) => !it.year ? "" : it.lastYear && it.lastYear !== it.year ? `${it.year}–${String(it.lastYear).slice(2)}` : `${it.year}`;
export const hoursOf = hrs;

/** An item's id on the reading list: a post is the same post wherever it shows. */
export const listIdOf = (n: AtlasNode) => n.kind === "post" ? "p:" + n.postId : n.id;

// A card's least room: two lines of its title, as wide as a Best of LessWrong card nearly. No card is drawn smaller;
// what doesn't fit folds into "N more".
const MIN_W = 96, MIN_H = 72;
const STRIP = 38, HEAD = 30, SECTION_GAP = 4;
const PAGE = 25; // an open section or a card shows about a screenful of cards
const YEAR_W = 2 * 120, YEAR_GAP = 14;
const LINE = 15; // 13px at line-height normal
const EASE = "cubic-bezier(.35,.05,.2,1)", DUR = 520;
const SUMMED = new Set(["group", "root", "chapter"]);
const WORK = new Set(["sequence", "collection", "chapter"]);
const LIST_STEP = 40, LIST_TOP = 6;
const ON_LIST: Record<ListStage, string> = { queue: "✓ On your list", reading: "✓ Reading", read: "✓ Read" };

interface Placed { node: AtlasNode, rect: Rect, role: "group" | "cell", strip?: boolean, bar?: boolean, open?: boolean }
interface Slice { el: HTMLElement, r: Rect, box: Rect | null, url: string | null }
type Layer = HTMLDivElement & { _els?: Map<string, HTMLElement>, _rects?: Map<string, Rect>, _slices?: Slice[], _morph?: object };

// Waits on the transitions themselves, not a timer: one that ends a glide early (slowed down in the devtools, or
// started late after a slow frame) cancels it, and the card jumps to its end.
function afterTransitions(el: Element, then: () => void) {
  const running = el.getAnimations({ subtree: true }).filter(a => a instanceof CSSTransition);
  void Promise.allSettled(running.map(a => a.finished)).then(then);
}

export function createAtlasMap(data: LibraryData, initial: AtlasViewState, els: AtlasElements, cb: AtlasCallbacks): AtlasMapHandle {
  const { map, panel, crumbs, list: listEl } = els;
  // The page's own pool: every work and the Best of LessWrong. Views with all posts in them come from the server.
  const pool = buildPool(data, null);
  let loading = 0, applied = 0;
  const state = {
    ...initial, sources: new Set(initial.sources),
    focus: null as AtlasNode | null, hover: null as AtlasNode | null, selected: null as AtlasNode | null,
  };
  let destroyed = false;

  // ---------- the tree: root → groups → items (→ chapters → posts); "more" nodes are made by the layout ----------
  let root: AtlasNode, nodes = new Map<string, AtlasNode>(), parents = new Map<string, AtlasNode>();
  function rebuild(served: LibraryViewGroup[] | null) {
    const groups = served ? served.map(g => ({ id: g.id, kind: "group" as const, title: g.title, hue: g.hue ?? undefined, art: g.art,
      topic: (g.topic ?? undefined) as AtlasNode["topic"], groupYear: g.groupYear ?? undefined, total: g.total, areaTotal: g.areaTotal,
      children: g.items.map(item => fromViewItem(item, pool)).filter((n): n is AtlasNode => !!n) }))
      : group(select(pool, state.sources), state.group, state.sort, state.sources, state.area, state.dir);
    root = { id: "root", kind: "root", title: "All", children: groups };
    nodes = new Map(); parents = new Map();
    walk(root, null);
  }
  function walk(n: AtlasNode, parent: AtlasNode | null) {
    nodes.set(n.id, n); if (parent) parents.set(n.id, parent);
    n.children?.forEach(c => walk(c, n));
  }
  /** How many items a node holds, also those the server hasn't sent yet. */
  const totalOf = (n: AtlasNode) => n.total ?? n.children!.length;
  /** Loads a group the server sent in part up to its first `upTo` items. */
  async function ensureLoaded(g: AtlasNode | null | undefined, upTo: number) {
    if (!g || g.total === undefined) return;
    const want = Math.min(upTo, g.total), have = g.children!.length;
    if (have >= want) return;
    loading++; saveState();
    try {
      const items = await cb.loadGroupItems(view(), g.id, have, Math.max(want - have, 60));
      for (const item of items) {
        const n = fromViewItem(item, pool);
        if (n && !nodes.has(n.id)) { g.children!.push(n); walk(n, g); }
      }
    } finally {
      loading--; saveState();
    }
  }
  const parentOf = (n: AtlasNode) => n.kind === "more" ? n.parent ?? null : parents.get(n.id) ?? null;
  const groupOf = (n: AtlasNode) => n.kind === "more" ? n.parent : parents.get(n.id);
  const focus = () => state.focus ?? root;
  let vals = new Map<AtlasNode, number>();
  function val(n: AtlasNode): number {
    let v = vals.get(n);
    if (v === undefined) {
      v = n.kind === "more" ? n.tile! : n.areaTotal ?? (SUMMED.has(n.kind) ? n.children!.reduce((a, c) => a + val(c), 0) : AREAS[state.area].of(n));
      vals.set(n, v);
    }
    return v;
  }
  const countPosts = (n: AtlasNode): number => n.kind === "post" ? 1 : n.posts ?? n.children!.reduce((a, c) => a + countPosts(c), 0);
  const minutesOf = (n: AtlasNode): number => n.kind === "post" || n.kind === "sequence" || n.kind === "collection" ? n.minutes! : n.children!.reduce((a, c) => a + minutesOf(c), 0);
  const hueOf = (n: AtlasNode) => (n.topic && topicByKey[n.topic]?.hue) || n.hue || "#6b6257";

  // ---------- reading state ----------
  const stageOfNode = (n: AtlasNode) => cb.stageOf(listIdOf(n));
  function readLook(n: AtlasNode): "read" | "reading" | null {
    const s = stageOfNode(n);
    if (s === "read") return "read";
    if (n.kind === "post") return n.postId && cb.isPostRead(n.postId) ? "read" : s === "reading" ? "reading" : null;
    if (n.kind === "sequence" || n.kind === "collection" || n.kind === "chapter") {
      const ps = leavesOf(n), read = ps.filter(p => p.postId && cb.isPostRead(p.postId)).length;
      if (ps.length && read === ps.length) return "read";
      if (read || s === "reading") return "reading";
    }
    return s === "reading" ? "reading" : null;
  }
  const leavesOf = (n: AtlasNode): AtlasNode[] => n.children ? n.children.flatMap(leavesOf) : [n];

  // ---------- layout ----------
  const minCell = () => state.area === "equal" ? 105 * 105 : MIN_W * MIN_H;
  // A section's least room: a card and its heading.
  const minGroupW = () => state.area === "equal" ? 105 : MIN_W, minGroupH = () => (state.area === "equal" ? 105 : MIN_H) + HEAD;
  // The sections as a squarified treemap, each with at least a card's room: those that come out too narrow or too
  // short are made larger and the map is laid out again (where the map is too small for all, some stay smaller).
  function groupRects(gs: AtlasNode[], full: Rect): Rect[] {
    let v = floored(gs.map(val), Math.min(1 / gs.length, minGroupW() * minGroupH() / (full.w * full.h)));
    for (let k = 0; k < 8; k++) {
      const rs = squarify(v, full);
      const short = rs.map(r => Math.max(1, minGroupW() / Math.max(1, r.w), minGroupH() / Math.max(1, r.h)));
      if (short.every(f => f < 1.001)) return rs;
      v = v.map((x, i) => x * Math.min(3, short[i] * 1.05));
    }
    return squarify(v, full);
  }
  /** Values raised so each one's share of the whole is at least `least`. */
  function floored(raw: number[], least: number): number[] {
    let v = raw;
    for (let k = 0; k < 5; k++) { const floor = least * v.reduce((a, b) => a + b, 0); v = raw.map(x => Math.max(x, floor)); }
    return v;
  }
  // "N more" is one tile the size of a typical one shown (the Best of LessWrong's "show all"), not the true size of
  // what it holds, or it would squeeze the rest into slivers.
  function moreOf(parent: AtlasNode, count: number, shown: AtlasNode[], all = false): AtlasNode {
    // Standing for all of a section's items (none shown before or beside it), it says how many there are, as the list's "All N in …".
    const title = `${all ? "All" : ""} ${count.toLocaleString("en")} ${all ? "" : "more"}`.trim();
    const more: AtlasNode = { id: "more:" + parent.id, kind: "more", title, count, parent,
      hue: parent.hue, topic: parent.topic, tile: shown.map(val).sort((a, b) => a - b)[Math.floor(shown.length / 2)] || 1 };
    nodes.set(more.id, more);
    return more;
  }
  // Cards in a rect (a squarified treemap): each card's area is its measure, floored at a card's least room; laid out
  // largest first, which keeps them near square, and "N more" last, so it takes the corner.
  function tiles(cells: AtlasNode[], rect: Rect): Rect[] {
    const v = floored(cells.map(val), Math.min(1 / cells.length, minCell() / (rect.w * rect.h)));
    const order = v.map((_, i) => i).sort((a, b) => Number(cells[a].kind === "more") - Number(cells[b].kind === "more") || v[b] - v[a] || a - b);
    const rs = squarify(order.map(i => v[i]), rect), out: Rect[] = new Array(cells.length);
    order.forEach((i, k) => { out[i] = rs[k]; });
    return out;
  }
  const roomy = (r: Rect) => r.w >= MIN_W - .5 && r.h >= MIN_H - .5;
  // One page of a parent's items from the i-th on: as many as fit with every card at least a card's least room,
  // the rest in "N more" when it is the last page shown. Only the items there are can be shown; "more" counts them all.
  function page(parent: AtlasNode, kids: AtlasNode[], i: number, rect: Rect, most: number, last: boolean) {
    const loaded = kids.length - i, left = Math.max(loaded, totalOf(parent) - i);
    if (rect.w < MIN_W - .5 || rect.h < MIN_H - .5) {
      // No room for a card: the whole room is one "N items" card, which opens the section.
      if (left <= 0 || rect.w < 1 || rect.h < 1) return { cells: [] as AtlasNode[], rs: [] as Rect[], used: 0 };
      return { cells: [moreOf(parent, left, [], i === 0)], rs: [rect], used: loaded };
    }
    // Equal cards stand in a grid of near-squares, as on the Best of LessWrong page, "N more" in its last square; the
    // grid is cut to the number of cards, so it fills the room.
    if (state.area === "equal") {
      const SQ = 105, maxC = Math.max(1, Math.floor(rect.w / SQ)), maxR = Math.max(1, Math.floor(rect.h / SQ));
      let n = Math.min(most, loaded, maxC * maxR);
      let cols = Math.min(maxC, Math.max(1, Math.round(Math.sqrt(n * rect.w / rect.h)))), rows = Math.ceil(n / cols);
      if (rows > maxR) { rows = maxR; cols = Math.min(maxC, Math.ceil(n / rows)); }
      if (left > n) n = Math.min(loaded, cols * rows);
      let shown = kids.slice(i, i + n), more: AtlasNode | null = null;
      if (last && left > n) { shown = kids.slice(i, i + n - 1); more = moreOf(parent, left - shown.length, shown, i === 0 && !shown.length); }
      const cells = more ? [...shown, more] : shown, ch = rect.h / Math.ceil(cells.length / cols);
      return { cells, used: shown.length, rs: cells.map((_, k) => {
        const row = Math.floor(k / cols), inRow = Math.min(cols, cells.length - (row * cols)), cw = rect.w / inRow;
        return { x: rect.x + ((k % cols) * cw), y: rect.y + (row * ch), w: cw, h: ch };
      }) };
    }
    for (let fits = Math.max(1, Math.min(most, loaded, Math.floor(rect.w * rect.h / minCell()))); ; fits--) {
      let shown = kids.slice(i, i + fits), more: AtlasNode | null = null;
      if (last && left > fits) { shown = kids.slice(i, i + fits - 1); more = moreOf(parent, left - shown.length, shown, i === 0 && !shown.length); }
      const cells = more ? [...shown, more] : shown, rs = tiles(cells, rect);
      if (fits === 1 || rs.every(roomy)) return { cells, rs, used: shown.length };
    }
  }
  // A parent's items page by page: the first page in rect, each "more" click one more page below it, so the cards
  // already shown stay where they are.
  function paged(parent: AtlasNode, kids: AtlasNode[], rect: Rect, grow: number, most = Infinity) {
    const out: Placed[] = [];
    let i = 0, y = rect.y;
    for (let p = 0; p <= grow && i < kids.length; p++) {
      const fits = Math.max(1, Math.min(most, Math.floor(rect.w * rect.h / minCell())));
      // A last, short page is only as tall as its cards need.
      const h = p === 0 ? rect.h : Math.min(rect.h, Math.max(160, Math.ceil(rect.h * Math.min(kids.length - i, fits) / fits)));
      const { cells, rs, used } = page(parent, kids, i, { x: rect.x, y, w: rect.w, h }, most, p === grow);
      if (!cells.length) break;
      cells.forEach((c, j) => out.push({ node: c, rect: rs[j], role: "cell" }));
      i += used; y += h;
    }
    return { out, bottom: y };
  }
  // Inside a work, posts keep their reading order unless sorted by size.
  function ordered(f: AtlasNode) {
    const kids = f.children!.filter(c => val(c) > 0);
    if (WORK.has(f.kind) && state.sort === "size") return kids.sort((a, b) => (state.dir === "up" ? -1 : 1) * (val(b) - val(a)));
    return kids;
  }
  const innerOf = (r: Rect) => ({ x: r.x, y: r.y + HEAD, w: r.w, h: r.h - HEAD });
  const hasRoom = (r: Rect) => r.w >= 1 && r.h >= HEAD + 1;
  function columns(gs: AtlasNode[], { x, y, w, h }: Rect): Rect[] {
    const v = floored(gs.map(val), Math.min(1 / gs.length, MIN_W / w));
    const t = v.reduce((a, b) => a + b, 0);
    let xx = x;
    return v.map(r => { const cw = w * r / t, rect = { x: xx, y, w: cw, h }; xx += cw; return rect; });
  }
  // By year, every year gets room for two columns of cards and a little space from the next; the map scrolls
  // sideways when they don't all fit.
  function yearColumns(gs: AtlasNode[], W: number, H: number): Rect[] {
    const w = Math.max(YEAR_W, (W - ((gs.length - 1) * YEAR_GAP)) / gs.length);
    return gs.map((_, i) => ({ x: i * (w + YEAR_GAP), y: 0, w, h: H }));
  }
  function layout(f: AtlasNode, W: number, H: number): { out: Placed[], height: number, pageH?: number, width?: number } {
    const full = { x: 0, y: 0, w: W, h: H };
    if (f.kind !== "root") {
      const { out, bottom } = paged(f, ordered(f), full, state.grow, PAGE);
      return { out, height: Math.max(H, bottom), pageH: H };
    }
    const gs = ordered(f), open = state.expanded ? gs.find(g => g.id === state.expanded) : undefined;
    if (!gs.length) return { out: [], height: H };
    if (!open && state.group === "year") {
      const rects = yearColumns(gs, W, H), out: Placed[] = [];
      gs.forEach((g, i) => {
        out.push({ node: g, rect: rects[i], role: "group" });
        out.push(...paged(g, g.children!, innerOf(rects[i]), 0).out);
      });
      return { out, height: H, width: rects[rects.length - 1].x + rects[rects.length - 1].w };
    }
    const rects = state.group === "year" ? columns(gs, full) : groupRects(gs, full);
    if (!open) {
      const out: Placed[] = [];
      gs.forEach((g, i) => {
        // A strip of the page between sections, on the sides that face another one.
        const r = rects[i], rect = { ...r, w: r.w - (r.x + r.w < W - .5 ? SECTION_GAP : 0), h: r.h - (r.y + r.h < H - .5 ? SECTION_GAP : 0) };
        out.push({ node: g, rect, role: "group" });
        if (hasRoom(rect)) out.push(...paged(g, g.children!, innerOf(rect), 0).out);
      });
      return { out, height: H };
    }
    return layoutOpen(gs, rects, open, W, H);
  }
  // One section opened in place: every other one is pushed to the edge it lay towards (left and right ones fold to
  // titles on end, those above and below to title bars), and the open one takes the room between.
  function layoutOpen(gs: AtlasNode[], rects: Rect[], open: AtlasNode, W: number, H: number) {
    const O = rects[gs.indexOf(open)];
    const sides: Record<"left" | "right" | "top" | "bottom", { g: AtlasNode, r: Rect }[]> = { left: [], right: [], top: [], bottom: [] };
    gs.forEach((g, i) => {
      if (g === open) return;
      const r = rects[i];
      const side = r.x + r.w <= O.x + .5 ? "left" : r.x >= O.x + O.w - .5 ? "right" : r.y + r.h <= O.y + .5 ? "top" : "bottom";
      sides[side].push({ g, r });
    });
    const byX = (a: { r: Rect }, b: { r: Rect }) => a.r.x - b.r.x || a.r.y - b.r.y, byY = (a: { r: Rect }, b: { r: Rect }) => a.r.y - b.r.y || a.r.x - b.r.x;
    sides.left.sort(byX); sides.right.sort(byX); sides.top.sort(byY); sides.bottom.sort(byY);
    const L = sides.left.length, R = sides.right.length, T = sides.top.length, B = sides.bottom.length;
    const cx = L * STRIP, cw = W - ((L + R) * STRIP);
    const inner = { x: cx, y: (T + 1) * HEAD, w: cw, h: H - ((T + B + 1) * HEAD) };
    const { out: cells, bottom } = paged(open, open.children!, inner, state.grow, PAGE);
    const height = Math.max(H, bottom + (B * HEAD)), out: Placed[] = [];
    sides.left.forEach(({ g }, j) => out.push({ node: g, rect: { x: j * STRIP, y: 0, w: STRIP, h: height }, role: "group", strip: true }));
    sides.right.forEach(({ g }, j) => out.push({ node: g, rect: { x: W - ((R - j) * STRIP), y: 0, w: STRIP, h: height }, role: "group", strip: true }));
    sides.top.forEach(({ g }, j) => out.push({ node: g, rect: { x: cx, y: j * HEAD, w: cw, h: HEAD }, role: "group", bar: true }));
    sides.bottom.forEach(({ g }, j) => out.push({ node: g, rect: { x: cx, y: height - ((B - j) * HEAD), w: cw, h: HEAD }, role: "group", bar: true }));
    out.push({ node: open, rect: { x: cx, y: T * HEAD, w: cw, h: height - ((T + B) * HEAD) }, role: "group", open: true }, ...cells);
    return { out, height, pageH: inner.h };
  }

  // ---------- art ----------
  const ownArt = (n: AtlasNode) => n.kind === "post" ? n.winner?.art ?? null : n.img ?? null;
  // The art a stage shows at rest: the group's own (a topic's or year's), else its first item's picture.
  function stageArt(n: AtlasNode | undefined | null): string | null {
    if (!n) return null;
    if (n.kind === "group") return n.art || n.children!.map(ownArt).find(Boolean) || null;
    if (n.kind === "more") return stageArt(n.parent);
    const own = n.kind === "sequence" || n.kind === "collection" ? n.banner || n.img : null;
    if (own) return own;
    for (let p = parentOf(n); p; p = parentOf(p)) { const a = stageArt(p); if (a) return a; }
    return null;
  }

  // ---------- drawing ----------
  // A cell is a card of the Best of LessWrong page: 13px sans in white at the bottom, a glow of black behind it, the
  // author top right on hover; no numbers, the area says how big it is.
  function cellHTML(n: AtlasNode, r: Rect) {
    const { w, h } = r;
    if (n.kind === "more") return w < 40 || h < 20 ? "" : `<div class="lab more">${esc(n.title)}</div>`;
    const q = !!stageOfNode(n);
    const add = w > 50 && h > 46
      ? `<button class="add${q ? " on" : ""}" data-add="${esc(n.id)}" aria-label="${q ? "On your reading list" : "Add to reading list"}">${q ? CHECK : PLUS}</button>` : "";
    // A card too small for a few words of its title shows none: the card above tells what it is.
    if (w < 76 || h < (2 * LINE) + 6) return add;
    const name = n.author?.displayName;
    const by = name && h > (3 * LINE) + 8 ? `<div class="au">${esc(name)}</div>` : "<div></div>";
    const lines = Math.min(6, Math.max(1, Math.floor((h - 6 - (name && h > (3 * LINE) + 8 ? LINE + 2 : 0)) / LINE)));
    return `<div class="lab">${by}<div class="t" style="-webkit-line-clamp:${lines}">${esc(n.title)}</div></div>${add}`;
  }
  function groupHead(n: AtlasNode, r: Rect, { strip = false, open = false } = {}) {
    if (strip) return `<div class="gh" data-id="${esc(n.id)}"><span class="gn">${esc(n.title)}</span></div>`;
    // The title at its size, or smaller where the section is narrow; cut short with "…" where even that doesn't fit.
    // Below libraryAtlasStyles' breakpoints.down('sm') every title is 16px.
    const fs = matchMedia("(max-width: 959.95px)").matches ? 16
      : [20, 16, 13].find(f => r.w >= (n.title.length * f * .5) + 14 + (open ? 30 : 0)) ?? 13;
    return `<div class="gh" data-id="${esc(n.id)}"><span class="gn"${fs < 20 ? ` style="font-size:${fs}px"` : ""}>${esc(n.title)}</span>`
      + (r.w >= (n.title.length * fs * .5) + 50 || open ? `<span class="tog" aria-hidden="true">+</span>` : "") + `</div>`;
  }
  // Grown below its first page, a stage's picture keeps its size and repeats below, mirrored every other time, as
  // the Best of LessWrong's grids repeat theirs; so the picture behind the first page never moves.
  function setStageArt(el: HTMLElement, url: string | null, pageH = 0, total = 0, fade = false) {
    const a = el.querySelector<HTMLElement>(":scope > .art.rest");
    el.dataset.art = url ?? "";
    // A section folding away in a morph fades its picture out: its leaving cards are see-through, and cut at once it
    // left them as bare outlines on the paper while they faded.
    if (a) a.style.opacity = !url && fade && a.style.backgroundImage ? "0" : "";
    if (a?.style.opacity) { el.querySelectorAll<HTMLElement>(":scope > .art.echo").forEach(e => { e.style.opacity = "0"; }); return; }
    const greyed = cb.signedIn(), unread = url && greyed ? unreadArt(url) : null;
    const want = url ? `url("${unread ?? url}")` : "";
    if (a && a.style.backgroundImage !== want) a.style.backgroundImage = want;
    a?.classList.toggle("filtered", !!url && greyed && !unread);
    el.querySelectorAll(":scope > .art.echo").forEach(e => e.remove());
    if (!a) return;
    const grown = !!url && pageH > 0 && total > pageH + 1;
    Object.assign(a.style, { height: grown ? `${pageH}px` : "", bottom: grown ? "auto" : "" });
    if (!grown) return;
    const top = a.offsetTop;
    for (let k = 1; k * pageH < total; k++)
      a.insertAdjacentHTML("afterend", `<div class="art echo${unread || !greyed ? "" : " filtered"}" style="top:${top + (k * pageH)}px;height:${pageH}px;background-image:${want.replace(/"/g, "'")}${k % 2 ? ";transform:scaleY(-1)" : ""}"></div>`);
  }

  let layer: Layer | null = null, busy = false;

  // A read card shows its own piece of its section's bright picture, placed so it lines up with the dark one under the
  // other cards (the picture is laid out as `cover`, so its natural size says where each piece lies).
  function sliceArt(target: Layer) {
    for (const { el, r, box, url } of target._slices ?? []) {
      const size = url ? naturalOf(url, () => sliceArt(target)) : null;
      if (!size || !box || !url) {
        el.style.removeProperty("--art");
        continue;
      }
      const k = Math.max(box.w / size.w, box.h / size.h), w = size.w * k, h = size.h * k;
      el.style.setProperty("--art", `url("${url}")`);
      el.style.setProperty("--art-size", `${w}px ${h}px`);
      el.style.setProperty("--art-pos", `${box.x + ((box.w - w) / 2) - r.x}px ${box.y + ((box.h - h) / 2) - r.y}px`);
    }
  }
  function naturalOf(url: string, then: () => void) {
    const known = naturalSizes.get(url);
    if (known && known !== "loading") return known;
    if (!known) {
      naturalSizes.set(url, "loading");
      const img = new Image();
      img.onload = () => { naturalSizes.set(url, { w: img.naturalWidth, h: img.naturalHeight }); if (!destroyed) then(); };
      img.onerror = () => naturalSizes.delete(url);
      img.src = url;
    }
    return null;
  }
  function paint(target: Layer, f: AtlasNode, { morph = false, enter = false } = {}) {
    vals = new Map();
    const W = map.clientWidth;
    // Pages grown below make the map taller; years wider than the map scroll sideways.
    map.style.height = "";
    let H = map.clientHeight, laid = layout(f, W, H);
    if ((laid.width ?? 0) > W + 1) { H -= map.offsetHeight - map.clientHeight || 10; laid = layout(f, W, H); }
    const { out: items, height, pageH, width = 0 } = laid;
    if (height > H) map.style.height = `${height}px`;
    Object.assign(target.style, { width: width > W + 1 ? `${width}px` : "", right: width > W + 1 ? "auto" : "" });
    if (!(width > W + 1)) map.scrollLeft = 0;
    const old = target._els ?? new Map<string, HTMLElement>(), next = new Map<string, HTMLElement>();
    target._rects = new Map();
    const staged = f.kind !== "root";
    target.className = `layer${staged ? " stage" : ""}${target.classList.contains("fresh") ? " fresh" : ""}`;
    // A zoomed-in view is one stage: the map shows its art behind the cells.
    if (staged) {
      if (!target.querySelector(":scope > .art")) target.insertAdjacentHTML("afterbegin", `<div class="art rest"></div><div class="art hov"></div>`);
      setStageArt(target, stageArt(f), pageH, height);
    } else target.querySelectorAll(":scope > .art").forEach(a => a.remove());
    if (morph) target.classList.add("morphing");
    let i = 0;
    for (const it of items) {
      const { node: n, rect: r } = it;
      const key = it.role + ":" + n.id;
      let el = old.get(key);
      const fresh = !el;
      if (!el) {
        el = document.createElement(it.role === "cell" && n.kind === "post" ? "a" : "div");
        el.dataset.id = n.id;
      }
      if (el instanceof HTMLAnchorElement && n.url) el.href = n.url;
      // Cells meet, so the picture behind them runs on unbroken; their white seams are their own borders.
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${Math.max(0, r.w)}px`, height: `${Math.max(0, r.h)}px` });
      target._rects.set(n.id, r);
      if (it.role === "group") {
        const pic = !it.strip && !it.bar ? stageArt(n) : null;
        el.className = `group stage${pic ? "" : " bare"}${it.strip ? " strip" : ""}${it.bar ? " bar" : ""}${it.open ? " open" : ""}`;
        el.style.setProperty("--hue", hueOf(n));
        if (fresh) el.innerHTML = `<div class="art rest"></div><div class="art hov"></div><div class="ghw"></div>`;
        setStageArt(el, pic, it.open ? pageH : 0, r.h - HEAD, morph);
        el.querySelector(".ghw")!.innerHTML = groupHead(n, r, it);
      } else {
        const look = readLook(n);
        el.className = `cell k-${n.kind}${n.kind === "post" && n.winner ? " winner" : ""}${look ? " " + look : ""}${state.selected === n ? " sel" : ""}`;
        el.innerHTML = cellHTML(n, r);
      }
      if (fresh) {
        if (morph || enter) {
          el.style.opacity = "0";
          const d = enter ? Math.min(500, i * 3) : 160;
          const shown = el;
          setTimeout(() => requestAnimationFrame(() => { shown.style.opacity = ""; }), d);
        }
        // Groups sit under the cells.
        if (it.role === "group") target.insertBefore(el, target.querySelector(":scope > .cell")); else target.appendChild(el);
      }
      old.delete(key); next.set(key, el); i++;
    }
    const leaving = [...old.values()];
    for (const el of leaving) {
      if (morph) { el.style.opacity = "0"; el.style.pointerEvents = "none"; } else el.remove();
    }
    target._els = next;
    // Where each card's stage picture lies: the zoomed-in view's, or its section's under the heading (one page tall
    // when pages have grown below it).
    target._slices = items.filter(it => it.role === "cell").map(it => {
      const el = next.get("cell:" + it.node.id)!, r = it.rect;
      if (staged) return { el, r, box: { x: 0, y: 0, w: W, h: pageH && height > pageH + 1 ? pageH : height }, url: target.dataset.art || null };
      const g = groupOf(it.node), gr = g && target._rects!.get(g.id), gEl = g && next.get("group:" + g.id);
      const grown = !!g && g.id === state.expanded && !!pageH && gr && gr.h - HEAD > pageH + 1;
      return { el, r, box: gr ? { x: gr.x, y: gr.y + HEAD, w: gr.w, h: grown ? pageH! : gr.h - HEAD } : null, url: gEl?.dataset.art || null };
    });
    sliceArt(target);
    if (morph) {
      const run = target._morph = {};
      afterTransitions(target, () => {
        leaving.forEach(el => el.remove());
        if (target._morph === run) target.classList.remove("morphing");
      });
    }
  }

  // ---------- the Best of LessWrong hover: a stage's art turns into the hovered work's ----------
  let hovStage: HTMLElement | null = null;
  function stageOf(n: AtlasNode): HTMLElement | null {
    if (focus().kind !== "root") return layer;
    const g = groupOf(n);
    return g ? layer?._els?.get("group:" + g.id) ?? null : null;
  }
  function stageHover(cellEl: Element | null, n: AtlasNode | null) {
    const stage = cellEl && n ? stageOf(n) : null;
    if (hovStage && hovStage !== stage) hovStage.classList.remove("hovering");
    hovStage = stage;
    if (!stage || !n) return;
    // The card's own picture, or else its section's, bright: the section lights up under the pointer either way.
    const url = ownArt(n) || stage.dataset.art || null, hov = stage.querySelector<HTMLElement>(":scope > .art.hov");
    if (!url || !hov) { stage.classList.remove("hovering"); return; }
    const want = `url("${url}")`;
    if (hov.style.backgroundImage === want) { stage.classList.add("hovering"); return; }
    const img = new Image();
    const show = () => { if (state.hover === n && hovStage === stage) { hov.style.backgroundImage = want; stage.classList.add("hovering"); } };
    img.onload = show; img.src = url;
    if (img.complete) show();
  }

  // ---------- opening a card ----------
  // A card opens by growing, as it is, until it fills the map; going back, the open view shrinks into its card.
  const isAncestor = (a: AtlasNode, b: AtlasNode) => { for (let x = parentOf(b); x; x = parentOf(x)) if (x === a) return true; return false; };
  const clipTo = (r: Rect, W: number, H: number) => `inset(${r.y}px ${Math.max(0, W - r.x - r.w)}px ${Math.max(0, H - r.y - r.h)}px ${r.x}px)`;
  function setFocus(next: AtlasNode, { push = true, enter = false } = {}) {
    const prev = state.focus;
    state.focus = next; state.selected = null; state.hover = null; state.grow = 0; hovStage = null;
    if (push) history.pushState(history.state, "", location.search + (next === root ? "" : "#" + encodeURIComponent(next.id)));
    const neu: Layer = document.createElement("div");
    map.appendChild(neu);
    paint(neu, next, { enter });
    const oldLayer = layer;
    layer = neu;
    renderAll();
    if (!oldLayer || !prev || matchMedia("(prefers-reduced-motion: reduce)").matches) { oldLayer?.remove(); return; }
    const W = map.clientWidth, H = map.clientHeight;
    const down = isAncestor(prev, next), up = isAncestor(next, prev);
    let r: Rect | null = null;
    if (down) for (let a: AtlasNode | null = next; a && !r; a = parentOf(a)) r = oldLayer._rects?.get(a.id) ?? null;
    else if (up) for (let a: AtlasNode | null = prev; a && !r; a = parentOf(a)) r = neu._rects?.get(a.id) ?? null;
    // A map scrolled sideways (years): the open view stands at the scroll's start, so the one it leaves moves with it;
    // coming back, the map scrolls to the card it came from.
    const sl = map.scrollLeft;
    if (down && sl && r) { oldLayer.style.transform = `translateX(${-sl}px)`; map.scrollLeft = 0; r = { ...r, x: r.x - sl }; }
    if (up && r && neu.style.width) {
      map.scrollLeft = Math.max(0, Math.min(r.x - ((W - r.w) / 2), map.scrollWidth - W));
      oldLayer.style.transform = `translateX(${map.scrollLeft}px)`; r = { ...r, x: r.x - map.scrollLeft };
    }
    if (!r || r.w < 1 || r.h < 1) {
      neu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      oldLayer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).onfinish = () => oldLayer.remove();
      return;
    }
    busy = true;
    const done = () => { oldLayer.remove(); neu.classList.remove("fresh"); busy = false; };
    if (down) {
      neu.classList.add("fresh");
      neu.animate([{ clipPath: clipTo(r, W, H) }, { clipPath: clipTo({ x: 0, y: 0, w: W, h: H }, W, H) }], { duration: DUR, easing: EASE }).onfinish = done;
    } else {
      map.appendChild(oldLayer); // the open view stays on top while it shrinks back into its card
      oldLayer.animate([{ clipPath: clipTo({ x: 0, y: 0, w: W, h: H }, W, H), opacity: 1 }, { clipPath: clipTo(r, W, H), opacity: .4 }],
        { duration: DUR, easing: EASE, fill: "forwards" }).onfinish = done;
    }
  }
  const zoomOut = () => { const p = parentOf(focus()); if (p) setFocus(p); };
  function activate(n: AtlasNode) {
    if (n.kind === "post") { if (n.url) cb.navigate(n.url); return; }
    if (n.kind === "group" && focus() === root) { void expand(n.id === state.expanded ? null : n.id); return; }
    if (n.kind === "more") {
      // At the top, "N more" opens its section in place; in an open section or a work, it adds the next page below.
      if (focus() === root && state.expanded !== n.parent!.id) void expand(n.parent!.id);
      else void growMore();
      return;
    }
    if (n !== focus()) setFocus(n);
  }
  async function expand(id: string | null) {
    state.expanded = id; state.grow = 0; state.hover = null; hovStage = null;
    await ensureLoaded(id ? nodes.get(id) : null, PAGE);
    if (destroyed || state.expanded !== id) return;
    saveState();
    if (layer) paint(layer, focus(), { morph: true });
    renderPanel(); renderList();
  }
  async function growMore() {
    const before = map.clientHeight;
    state.grow++; state.hover = null; hovStage = null;
    await ensureLoaded(focus() === root && state.expanded ? nodes.get(state.expanded) : null, PAGE * (state.grow + 1));
    if (destroyed) return;
    saveState();
    if (layer) paint(layer, focus(), { morph: true });
    renderPanel(); renderList();
    const top = map.getBoundingClientRect().top + scrollY + before - 160;
    if (top > scrollY) scrollTo({ top, behavior: "smooth" });
  }

  // ---------- pointer on the map ----------
  let lastPointer = "mouse", lastX = 0, lastY = 0;
  const nodeAt = (t: EventTarget | null) => { const el = (t as Element | null)?.closest?.<HTMLElement>("[data-id]"); return el ? nodes.get(el.dataset.id!) ?? null : null; };
  const onPointerDown = (e: PointerEvent) => { lastPointer = e.pointerType; lastX = e.clientX; lastY = e.clientY; };
  const onPointerMove = (e: PointerEvent) => {
    lastX = e.clientX; lastY = e.clientY;
    if (e.pointerType !== "mouse") return;
    const b = busy ? null : (e.target as Element).closest?.<HTMLElement>(".add") ?? null;
    if (b !== tipFor) showTip(b);
    if (busy) return;
    placeCard();
    const el = (e.target as Element).closest?.<HTMLElement>(".cell") ?? null, n = el ? nodes.get(el.dataset.id!) ?? null : nodeAt(e.target);
    if (n !== state.hover) { state.hover = n; stageHover(el, n); dim(n); renderPanel(); }
  };
  const onPointerLeave = () => { showTip(null); state.hover = null; stageHover(null, null); dim(null); renderPanel(); };
  // As on the Best of LessWrong page: while one card is hovered, the other cards of its section darken.
  function dim(n: AtlasNode | null) {
    const top = focus().kind === "root";
    const g = n && n.kind !== "group" ? (top ? groupOf(n) : focus()) : null;
    layer?._els?.forEach((el, key) => {
      if (!key.startsWith("cell:")) return;
      const m = nodes.get(el.dataset.id!);
      el.classList.toggle("dim", !!g && !!m && m !== n && (!top || groupOf(m) === g));
    });
    // The section the pointer is in lights its title (the open one's is lit anyway).
    const sec = n && top ? (n.kind === "group" ? n : groupOf(n)) : null;
    layer?._els?.forEach((el, key) => { if (key.startsWith("group:")) el.classList.toggle("hot", !!sec && key === "group:" + sec.id); });
  }
  const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  const onMapClick = (e: MouseEvent) => {
    const add = (e.target as Element).closest<HTMLElement>("[data-add]");
    if (add) { e.preventDefault(); e.stopPropagation(); toggle(nodes.get(add.dataset.add!), add); return; }
    const n = nodeAt(e.target);
    if (!n) return;
    if (n.kind === "post" && !plainClick(e)) return; // a new tab, as any link
    e.preventDefault();
    if (busy) return;
    if (lastPointer === "touch" || lastPointer === "pen") { if (state.selected === n) activate(n); else select1(n); return; }
    activate(n);
  };
  const back = () => { if (state.expanded && focus() === root) void expand(null); else zoomOut(); };
  const onMapKey = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); back(); } };
  const onDocKey = (e: KeyboardEvent) => { if (e.key === "Escape" && document.activeElement === document.body) back(); };
  function select1(n: AtlasNode) {
    state.selected = n; state.hover = null;
    layer?.querySelectorAll(".sel").forEach(el => el.classList.remove("sel"));
    layer?._els?.get("cell:" + n.id)?.classList.add("sel");
    renderPanel();
  }
  function deselect() { state.selected = null; layer?.querySelectorAll(".sel").forEach(el => el.classList.remove("sel")); renderPanel(); }

  function toggle(n: AtlasNode | undefined, from: Element) {
    if (!n) return;
    const g = groupOf(n);
    // A chapter has no page of its own: it opens at its first post.
    cb.toggleList({ id: listIdOf(n), kind: n.kind, title: n.title, url: n.url ?? leavesOf(n)[0]?.url ?? "", minutes: minutesOf(n),
      author: n.author?.displayName ?? null, img: ownArt(n) ?? stageArt(g ?? n), hue: hueOf(n) },
      (from.closest(".cell, .panel") ?? from).getBoundingClientRect());
  }
  function syncMarks() {
    layer?._els?.forEach((el, key) => {
      if (!key.startsWith("cell:")) return;
      const m = nodes.get(el.dataset.id!);
      if (!m) return;
      const look = readLook(m);
      el.classList.toggle("read", look === "read"); el.classList.toggle("reading", look === "reading");
    });
    for (const b of document.querySelectorAll<HTMLElement>("[data-add]")) {
      const m = nodes.get(b.dataset.add!);
      if (!m) continue;
      const s = stageOfNode(m);
      b.classList.toggle("on", !!s);
      if (b.classList.contains("qbtn")) b.textContent = s ? ON_LIST[s] : "+ Reading list";
      else b.innerHTML = s ? CHECK : PLUS;
    }
    if (tipFor) showTip(tipFor.isConnected ? tipFor : null);
  }

  // The tip over a card's + or ✓, as LessWrong's tooltips; fixed in the map, so no card's edge cuts it.
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  map.appendChild(tip);
  let tipFor: HTMLElement | null = null;
  function showTip(b: HTMLElement | null) {
    tipFor = b;
    if (!b) { tip.classList.remove("show"); return; }
    tip.innerHTML = b.classList.contains("on") ? "<b>Saved to reading list</b><span>Click to remove from reading list</span>" : "<b>Add to reading list</b>";
    const r = b.getBoundingClientRect();
    tip.style.transform = `translate(${Math.round(r.left + (r.width / 2) - (tip.offsetWidth / 2))}px, ${Math.round(r.top - tip.offsetHeight - 6)}px)`;
    tip.classList.add("show");
  }

  // ---------- the reading list's lengths ----------
  // Every item of the pool by its list id, with the work it is part of: a post on its own (the Best of LessWrong) comes
  // first, so it is no part; one only in works is a part of the first (a collection before the sequences in it).
  let listIndex: Map<string, { node: AtlasNode, work: AtlasNode | null }> | null = null;
  function listInfo(id: string): ListInfo | null {
    if (!listIndex) {
      const ix = new Map<string, { node: AtlasNode, work: AtlasNode | null }>();
      const visit = (n: AtlasNode, work: AtlasNode | null) => {
        if (!ix.has(listIdOf(n))) ix.set(listIdOf(n), { node: n, work });
        n.children?.forEach(c => visit(c, n.kind === "sequence" || n.kind === "collection" ? n : work));
      };
      pool.forEach(n => visit(n, null));
      listIndex = ix;
    }
    const hit = listIndex.get(id);
    if (!hit) return null;
    const posts = leavesOf(hit.node).filter(p => p.kind === "post"), read = posts.filter(p => p.postId && cb.isPostRead(p.postId));
    return { partOf: hit.work ? { id: listIdOf(hit.work), title: hit.work.title } : null, posts: posts.length, readPosts: read.length, minutes: minutesOf(hit.node),
      readMinutes: read.reduce((a, p) => a + (p.minutes ?? 0), 0) };
  }

  // ---------- crumbs, the card ----------
  function renderCrumbs() {
    const path: AtlasNode[] = [];
    for (let a: AtlasNode | null = focus(); a; a = parentOf(a)) path.unshift(a);
    crumbs.hidden = path.length < 2;
    if (path.length < 2) { crumbs.innerHTML = ""; return; }
    crumbs.innerHTML = `<button class="up" title="Back (Esc)">← Back</button>`
      + path.map((a, i) => i === path.length - 1 ? `<span class="here">${esc(a.title)}</span>`
        : `<button data-id="${esc(a.id)}">${esc(a.title)}</button><span class="sep">›</span>`).join("");
  }
  const onCrumbsClick = (e: MouseEvent) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b || busy) return;
    if (b.classList.contains("up")) return zoomOut();
    const n = nodes.get(b.dataset.id!);
    if (n) setFocus(n);
  };
  // The card: what the pointer rests on, following it beside the pointer; on touch, what was tapped, with its buttons.
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  function renderPanel() {
    const n = state.selected || (state.hover && state.hover.kind !== "root" ? state.hover : null);
    clearTimeout(showTimer);
    if (!n) { panel.classList.remove("show", "sel"); return; }
    panel.innerHTML = cardFor(n, !!state.selected);
    panel.classList.toggle("sel", !!state.selected);
    placeCard();
    if (state.selected || panel.classList.contains("show")) panel.classList.add("show");
    else showTimer = setTimeout(() => panel.classList.add("show"), 250);
  }
  function placeCard() {
    // Below libraryAtlasStyles' breakpoints.down('sm') the card is a sheet from the bottom, placed by its CSS.
    if (matchMedia("(max-width: 959.95px)").matches) { panel.style.transform = ""; return; }
    const w = panel.offsetWidth, h = panel.offsetHeight, gap = 18;
    let x = lastX + gap + w > innerWidth - 8 ? lastX - gap - w : lastX + gap;
    let y = Math.max(72, Math.min(lastY + gap, innerHeight - 8 - h));
    // Beside the card it tells of, as LessWrong's previews stand beside their link, never over it; beside the pointer
    // only for a card too wide to stand beside.
    const n = state.selected || state.hover;
    const r = n ? layer?._els?.get("cell:" + n.id)?.getBoundingClientRect() : undefined;
    if (r && r.width < innerWidth / 3) {
      const right = r.right + 8, left = r.left - 8 - w;
      if (right + w <= innerWidth - 8 || left >= 8) {
        x = right + w <= innerWidth - 8 ? right : left;
        y = Math.max(72, Math.min(r.top, innerHeight - 8 - h));
      }
    }
    panel.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function cardFor(n: AtlasNode, buttons: boolean) {
    const kind = { root: "", group: GROUPS[state.group].label, more: "The rest", collection: "Core collection", chapter: "Chapter",
      sequence: n.sources?.has("communitySeq") ? "Community sequence" : "Curated sequence",
      post: n.winner ? `Best of LessWrong ${n.winner.year} · #${n.winner.ranking + 1}` : n.curatedAt ? "Curated post" : "Post" }[n.kind];
    const pic = n.kind === "post" ? n.winner?.art : n.kind === "group" || n.kind === "more" ? stageArt(n) : n.banner || n.img;
    const date = n.date ? new Date(n.date).toLocaleDateString("en", { year: "numeric", month: "short" }) : null;
    const work = n.kind === "sequence" || n.kind === "collection";
    const meta = n.kind === "post" ? [date, `${n.score!.toLocaleString("en")} karma`, `${n.minutes} min`]
      : work ? [years(n), plural(n.posts!, "post"), hrs(n.minutes!), `${n.karma!.toLocaleString("en")} karma`]
      : n.kind === "more" ? [plural(n.count!, "item")]
      : [plural(totalOf(n), "item"), n.total === undefined ? hrs(minutesOf(n)) : null];
    const by = (n.kind === "post" || work) && n.author?.displayName ? `<div class="p-au">by ${esc(n.author.displayName)}</div>` : "";
    const actions: string[] = [];
    if (buttons) {
      if (n.kind === "post") actions.push(`<a class="btn primary" href="${esc(n.url)}" data-nav>Read</a>`);
      if (work) actions.push(`<a class="btn" href="${esc(n.url)}" data-nav>Open</a>`);
      if (n.children) actions.push(`<button class="btn${work ? "" : " primary"}" data-act="zoom" data-id="${esc(n.id)}">Look inside</button>`);
      if (n.kind === "post" || n.kind === "chapter" || work) {
        const s = stageOfNode(n);
        actions.push(`<button class="btn qbtn${s ? " on" : ""}" data-add="${esc(n.id)}">${s ? ON_LIST[s] : "+ Reading list"}</button>`);
      }
    }
    return `${buttons ? `<button class="grab" aria-label="Close"></button>` : ""}${pic ? `<div class="p-img" style="background-image:url('${esc(pic)}')"></div>` : ""}
      <div class="p-body"><div class="p-kind">${esc(kind)}</div><h2 class="p-title">${esc(n.title)}</h2>${by}
      <div class="p-by">${meta.filter(Boolean).map(esc).join(" · ")}</div>
      ${work && n.description ? `<p class="p-desc">${esc(n.description)}</p>` : ""}${actions.length ? `<div class="p-actions">${actions.join("")}</div>` : ""}</div>`;
  }
  const onPanelClick = (e: MouseEvent) => {
    const t = e.target as Element;
    const add = t.closest<HTMLElement>("[data-add]");
    if (add) { toggle(nodes.get(add.dataset.add!), add); return; }
    const nav = t.closest<HTMLAnchorElement>("a[data-nav]");
    if (nav && plainClick(e)) { e.preventDefault(); cb.navigate(nav.getAttribute("href")!); return; }
    const b = t.closest<HTMLElement>("[data-act]");
    if (b?.dataset.act === "zoom") { const n = nodes.get(b.dataset.id!); deselect(); if (n) activate(n); return; }
    if (t.closest(".grab")) deselect();
  };

  // ---------- the list under the map: what is in view, as LessWrong lists posts and sequences ----------
  let listShown = 0, listOf: AtlasNode | null = null;
  const listSubject = () => focus() !== root ? focus() : (state.expanded && nodes.get(state.expanded)) || root;
  function rowHTML(n: AtlasNode) {
    const date = n.date ? new Date(n.date).toLocaleDateString("en", { year: "numeric", month: "short" }) : "";
    if (n.kind === "post") return `<a class="li li-post" href="${esc(n.url)}" data-nav data-id="${esc(n.id)}">
      <span class="li-karma">${n.score}</span><span class="li-title">${n.winner ? `<span class="li-star" title="Best of LessWrong ${n.winner.year}">★</span>` : ""}${esc(n.title)}</span>
      <span class="li-meta">${[n.author?.displayName, date, `${n.minutes} min`].filter(Boolean).map(esc).join(" · ")}</span></a>`;
    const work = n.kind === "sequence" || n.kind === "collection";
    const img = work ? n.img || n.banner : null;
    const meta = work ? [n.author?.displayName, plural(n.posts!, "post"), hrs(n.minutes!), `${n.karma!.toLocaleString("en")} karma`]
      : [plural(countPosts(n), "post"), hrs(minutesOf(n))];
    return `<button class="li li-work" data-id="${esc(n.id)}">
      <span class="li-img"${img ? ` style="background-image:url('${esc(img)}')"` : ""}></span>
      <span class="li-main"><span class="li-title">${esc(n.title)}</span><span class="li-meta">${meta.filter(Boolean).map(esc).join(" · ")}</span></span></button>`;
  }
  function renderList() {
    if (!root) return;
    const n = listSubject();
    if (n !== listOf) { listOf = n; listShown = LIST_STEP; }
    const count = (c: AtlasNode) => plural(totalOf(c), c.children!.every(k => k.kind === "post") ? "post"
      : c.children!.every(k => k.kind === "sequence" || k.kind === "collection") ? "sequence" : c.children!.every(k => k.kind === "chapter") ? "chapter" : "item");
    if (n === root) {
      listEl.innerHTML = root.children!.map(g => `<div class="lgroup"><h3 class="lh"><button data-open="${esc(g.id)}">${esc(g.title)}</button><span>${count(g)}</span></h3>
        <div class="lrows">${g.children!.slice(0, LIST_TOP).map(rowHTML).join("")}</div>
        ${totalOf(g) > LIST_TOP ? `<button class="lmore" data-open="${esc(g.id)}">All ${totalOf(g).toLocaleString("en")} in ${esc(g.title)}</button>` : ""}</div>`).join("");
      return;
    }
    const kids = ordered(n), total = Math.max(kids.length, totalOf(n));
    listEl.innerHTML = `<div class="lgroup"><h3 class="lh"><span class="lh-name">${esc(n.title)}</span><span>${count(n)}</span></h3>
      <div class="lrows">${kids.slice(0, listShown).map(rowHTML).join("")}</div>
      ${total > listShown ? `<button class="lmore" data-list-more>Show ${Math.min(LIST_STEP, total - listShown)} more of ${total.toLocaleString("en")}</button>` : ""}</div>`;
  }
  const onListClick = (e: MouseEvent) => {
    const t = e.target as Element;
    const o = t.closest<HTMLElement>("[data-open]");
    if (o) { void expand(o.dataset.open!); map.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (t.closest("[data-list-more]")) {
      listShown += LIST_STEP;
      void ensureLoaded(listSubject(), listShown).then(renderList);
      return;
    }
    const nav = t.closest<HTMLAnchorElement>("a[data-nav]");
    if (nav && plainClick(e)) { e.preventDefault(); cb.navigate(nav.getAttribute("href")!); return; }
    const row = t.closest<HTMLElement>(".li-work");
    if (row) { const n = nodes.get(row.dataset.id!); if (n && !busy) { map.scrollIntoView({ behavior: "smooth", block: "start" }); activate(n); } }
  };
  // A row under the pointer lights its card on the map.
  const onListOver = (e: PointerEvent) => {
    const id = (e.target as Element).closest<HTMLElement>(".li")?.dataset.id;
    layer?._els?.forEach((el, key) => { if (key.startsWith("cell:")) el.classList.toggle("hl", key === "cell:" + id); });
  };
  const onListLeave = () => layer?.querySelectorAll(".hl").forEach(el => el.classList.remove("hl"));

  // ---------- the view, kept in the address ----------
  const view = (): AtlasViewState => ({ sources: new Set(state.sources), group: state.group, sort: state.sort, dir: state.dir,
    area: state.area, expanded: state.expanded, grow: state.grow });
  function saveState() {
    const u = new URLSearchParams(location.search);
    for (const k of ["view", "s", "g", "o", "a", "d", "x", "more"]) u.delete(k);
    u.set("s", [...state.sources].join(",")); u.set("g", state.group); u.set("o", state.sort); u.set("a", state.area);
    if (state.dir === "up") u.set("d", "up");
    if (state.expanded) u.set("x", state.expanded);
    if (state.expanded && state.grow && focus() === root) u.set("more", String(state.grow));
    history.replaceState(history.state, "", "?" + u + location.hash);
    cb.onViewChange(view(), loading > 0);
  }
  function renderAll() { renderCrumbs(); renderPanel(); renderList(); }

  async function apply(changes: Partial<AtlasViewState> & { resetFocus?: boolean } = {}, { morph = true } = {}) {
    const { resetFocus, ...rest } = changes;
    Object.assign(state, rest);
    if (!state.sources.has("bolw") && state.sort === "rank") state.sort = "karma";
    if (resetFocus && state.focus && state.focus !== root) { history.replaceState(history.state, "", location.search); state.focus = null; }
    // A newer view may be asked for while the server lays this one out: only the latest is shown.
    const ticket = ++applied;
    let served: LibraryViewGroup[] | null = null;
    if (needsAllPosts(state.sources)) {
      loading++; saveState();
      try {
        served = await cb.loadView(view());
      } finally {
        loading--;
      }
      if (destroyed || ticket !== applied) return;
    }
    const chain: string[] = [];
    for (let a: AtlasNode | null = state.focus; a; a = parentOf(a)) chain.push(a.id);
    rebuild(served);
    if (state.expanded && !root.children!.some(g => g.id === state.expanded)) { state.expanded = null; state.grow = 0; }
    await ensureLoaded(state.expanded ? nodes.get(state.expanded) : null, PAGE * (state.grow + 1));
    if (destroyed || ticket !== applied) return;
    saveState();
    const keep = chain.map(id => nodes.get(id)).find(Boolean) ?? root;
    if (!layer) return setFocus(keep, { push: false, enter: true });
    if (keep.id !== state.focus?.id) return setFocus(keep, { push: false }); // what we looked at is gone: fade to its nearest ancestor
    state.focus = keep; state.hover = null; state.selected = null; hovStage = null;
    paint(layer, keep, { morph });
    renderAll();
  }

  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); return (id && nodes.get(id)) || null; };
  const onPopState = () => { const n = fromHash() ?? root; if (n !== state.focus) setFocus(n, { push: false }); };
  // Only a change of width lays the map out anew (its height follows the layout).
  let rt: ReturnType<typeof setTimeout> | undefined, lastW = 0;
  const resize = new ResizeObserver(() => {
    if (map.clientWidth === lastW) return;
    lastW = map.clientWidth; clearTimeout(rt);
    rt = setTimeout(() => { if (layer) paint(layer, focus()); }, 120);
  });

  map.addEventListener("pointerdown", onPointerDown);
  map.addEventListener("pointermove", onPointerMove);
  map.addEventListener("pointerleave", onPointerLeave);
  map.addEventListener("click", onMapClick);
  map.addEventListener("keydown", onMapKey);
  document.addEventListener("keydown", onDocKey);
  crumbs.addEventListener("click", onCrumbsClick);
  panel.addEventListener("click", onPanelClick);
  listEl.addEventListener("click", onListClick);
  listEl.addEventListener("pointerover", onListOver);
  listEl.addEventListener("pointerleave", onListLeave);
  addEventListener("popstate", onPopState);
  resize.observe(map);

  void apply({}, { morph: false }).then(() => {
    const n = fromHash();
    if (n && n !== root && !destroyed) setFocus(n, { push: false });
  });

  return {
    apply: changes => apply(changes),
    syncMarks,
    listInfo,
    destroy() {
      destroyed = true;
      resize.disconnect(); clearTimeout(rt); clearTimeout(showTimer);
      map.removeEventListener("pointerdown", onPointerDown);
      map.removeEventListener("pointermove", onPointerMove);
      map.removeEventListener("pointerleave", onPointerLeave);
      map.removeEventListener("click", onMapClick);
      map.removeEventListener("keydown", onMapKey);
      document.removeEventListener("keydown", onDocKey);
      crumbs.removeEventListener("click", onCrumbsClick);
      panel.removeEventListener("click", onPanelClick);
      listEl.removeEventListener("click", onListClick);
      listEl.removeEventListener("pointerover", onListOver);
      listEl.removeEventListener("pointerleave", onListLeave);
      removeEventListener("popstate", onPopState);
      map.replaceChildren(); panel.replaceChildren(); crumbs.replaceChildren(); listEl.replaceChildren();
    },
  };
}

