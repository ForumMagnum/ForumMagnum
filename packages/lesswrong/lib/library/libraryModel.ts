// The Library's model: every work it knows (sequences, core collections) and every post worth showing
// (Best of LessWrong, curated posts, all posts with 25+ karma) in one pool of items; a view picks some
// by source, groups, sorts and sizes them.
import type { LibraryAllPosts, LibraryAuthor, LibraryData, LibraryPost, LibrarySequence, LibraryTag, LibraryViewItem } from '@/lib/library/libraryTypes';
import { reviewWinnerSectionsInfo, reviewWinnerYearGroupsInfo, type CoordinateInfo } from '@/lib/reviewWinnerSections';
import { cloudinaryCloudName } from '@/lib/instanceSettings';

export type TopicKey = "rationality" | "optimization" | "modeling" | "practical" | "ai strategy" | "ai safety" | "other";
export type SourceKey = "curatedSeq" | "communitySeq" | "core" | "bolw" | "curatedPosts" | "everything";
export type GroupKey = "topic" | "year" | "author" | "kind" | "none";
export type SortKey = "size" | "karma" | "date" | "rank";
export type AreaKey = "time" | "karma" | "equal";
export type SortDir = "up" | "down";

export interface Winner {
  year: number
  category: string
  ranking: number
  order: number
  art: string | null
}

export type NodeKind = "root" | "group" | "sequence" | "collection" | "chapter" | "post" | "more";

/** A node of the map's tree: root → groups → items (works or posts) → chapters → posts. */
export interface AtlasNode {
  id: string
  kind: NodeKind
  title: string
  url?: string
  author?: LibraryAuthor | null
  minutes?: number
  karma?: number
  /** A post's karma, or a work's median post karma. */
  score?: number
  date?: string | null
  lastDate?: string | null
  year?: number | null
  lastYear?: number | null
  topic?: TopicKey
  sources?: Set<SourceKey>
  img?: string | null
  banner?: string | null
  winner?: Winner | null
  curatedAt?: string | null
  description?: string
  postId?: string
  /** A work's number of posts. */
  posts?: number
  children?: AtlasNode[]
  // groups
  hue?: string
  art?: string | null
  groupYear?: number | string
  /** A group the server sent in part: how many items it holds, and the sum of their areas. */
  total?: number
  areaTotal?: number
  // "more"
  parent?: AtlasNode
  tile?: number
  /** How many items a "more" stands for. */
  count?: number
}

/** The core collections shown as works, with what the old Core Reading section said about them. */
const CORE_COLLECTIONS: Record<string, { topic: TopicKey, url: string, imageUrl: string, description: string }> = {
  rationality: { topic: "rationality", url: "/rationality",
    imageUrl: "https://res.cloudinary.com/lesswrong-2-0/image/upload/v1657767459/mississippi-compass_gwqjvs.png",
    description: "How can we think better on purpose? Why should we think better on purpose? For two years Eliezer Yudkowsky wrote a blogpost a day, braindumping thoughts on rationality, ambition and artificial intelligence. Those posts were edited into this introductory collection, recommended reading for all LessWrong users." },
  hpmor: { topic: "other", url: "/hpmor",
    imageUrl: "https://res.cloudinary.com/lesswrong-2-0/image/upload/v1657774172/DALL_E_2022-07-13_21.49.04_-_11_year_old_wizard_boy_with_short_messy_black_hair_and_glasses_standing_upright_looking_intently_at_the_camera_casting_a_question_spell_glowing_wh_l1ls1k.png",
    description: "What if Harry Potter was a scientist? What would you do if the universe had magic in it? A story that conveys many rationality concepts, making them more visceral and emotionally compelling." },
  codex: { topic: "modeling", url: "/codex",
    imageUrl: "https://res.cloudinary.com/lesswrong-2-0/image/upload/v1657688283/codex_u7ptgt.png",
    description: "Essays by Scott Alexander exploring science, medicine, philosophy, futurism, and politics. (There's also one about hallucinatory cactus people but it's not representative)." },
};

/** A Cloudinary crop of an art image, as the Best of LessWrong page cuts its book grids. */
export function cropArt(url: string | null | undefined, crop: { x: number, y: number, w: number, flip?: boolean } | null, width = 1200): string | null {
  if (!url) return null;
  if (!crop) return url.replace("upload/", `upload/w_${width}/`);
  const c = (n: number) => Math.min(1, Math.max(0, n)).toFixed(3);
  return url.replace("upload/", `upload/c_crop,w_${c(crop.w)},x_${c(crop.x)},y_${c(crop.y)},h_1/${crop.flip ? "a_hflip/" : ""}w_${width}/`);
}
const leftCrop = (k: Pick<CoordinateInfo, "leftXPct" | "leftYPct" | "leftWidthPct" | "leftFlipped">) =>
  ({ x: k.leftXPct, y: k.leftYPct, w: 3 * k.leftWidthPct, flip: !!k.leftFlipped });

interface Topic { key: TopicKey, name: string, hue: string, art: string | null }
const sectionArt = (key: Exclude<TopicKey, "other">) => cropArt(reviewWinnerSectionsInfo[key].imgUrl, leftCrop(reviewWinnerSectionsInfo[key].coords));
// The Best of LessWrong's six categories, in its order and with its art, and a seventh for what fits none of them.
export const TOPICS: Topic[] = [
  { key: "rationality", name: "Rationality", hue: "#4e7a4c", art: sectionArt("rationality") },
  { key: "optimization", name: "Optimization", hue: "#6c5378", art: sectionArt("optimization") },
  { key: "modeling", name: "World", hue: "#8a6a38", art: sectionArt("modeling") },
  { key: "practical", name: "Practical", hue: "#a05a3c", art: sectionArt("practical") },
  { key: "ai strategy", name: "AI Strategy", hue: "#4a7a7c", art: sectionArt("ai strategy") },
  { key: "ai safety", name: "Technical AI Safety", hue: "#3d5a75", art: sectionArt("ai safety") },
  { key: "other", name: "Fiction & Community", hue: "#93566a", art: null },
];
export const topicByKey = Object.fromEntries(TOPICS.map(t => [t.key, t])) as Record<TopicKey, Topic>;

function yearArt(year: number | string): string | null {
  const info = (reviewWinnerYearGroupsInfo as Partial<Record<number | string, { imgUrl: string, coords: CoordinateInfo }>>)[year];
  return info ? cropArt(info.imgUrl, leftCrop(info.coords)) : null;
}

/** A winner's own art, cut like the first book of a row on the Best of LessWrong page. */
function winnerArt(url: string | null, coords: LibraryData["reviewWinners"][string]["coordinates"], width = 900): string | null {
  if (!url) return null;
  return cropArt(url, coords ? leftCrop(coords) : null, width)?.replace("f_auto,q_auto", "f_auto,q_auto:eco") ?? null;
}

export const SOURCES: { key: SourceKey, name: string, note?: string }[] = [
  { key: "curatedSeq", name: "Curated sequences" },
  { key: "communitySeq", name: "Community sequences" },
  { key: "core", name: "Core collections" },
  { key: "bolw", name: "Best of LessWrong" },
  { key: "curatedPosts", name: "Curated posts" },
  { key: "everything", name: "Everything", note: "All posts with 25+ karma" },
];

// ---------- topics ----------
const STRATEGY_RE = /timelines|governance|takeoff|forecast|existential risk|threat model|risk concrete|coordination|compute|transformative|effective altruism|futurism|slowing down|success model|dealmaking|economic|fieldbuilding|regulation|rights|welfare|self-improvement|explosion|open source ai|politic|arms race|moratorium|public materials|negotiation|government|policy|capabilities|emulation|pivotal|multipolar|persuasion|automation|ai risk/i;
const CORE_TOPICS: Record<string, TopicKey> = { "Rationality": "rationality", "World Modeling": "modeling", "World Optimization": "optimization", "Practical": "practical", "Community": "other", "Site Meta": "other" };

function postTopic(tagNames: string[], winner: Winner | null): TopicKey {
  if (winner?.category && winner.category in topicByKey) return winner.category as TopicKey;
  if (tagNames.some(t => /^Fiction/.test(t))) return "other";
  const core = tagNames.find(t => t === "AI" || CORE_TOPICS[t]);
  if (core === "AI" || (!core && tagNames.some(t => /\bAI\b|alignment|interpretab|language model|machine learning/i.test(t)))) {
    return tagNames.some(t => t !== "AI" && STRATEGY_RE.test(t)) ? "ai strategy" : "ai safety";
  }
  return core ? CORE_TOPICS[core] : "modeling";
}

// A sequence's topic, from its posts' tags: the core tag most of them carry, AI split into strategy and safety.
const STRATEGY_TAGS = new Set(["AI Timelines", "AI Governance", "AI Takeoff", "Forecasting & Prediction",
  "Technological Forecasting", "Existential risk", "Threat Models (AI)", "AI Risk Concrete Stories",
  "Coordination / Cooperation", "Law and Legal systems", "Compute", "Moore's Law", "Transformative AI",
  "Effective altruism", "Futurism", "History", "Slowing Down AI", "AI Success Models", "Dealmaking (AI)",
  "Economics", "Economic Consequences of AGI", "AI Alignment Fieldbuilding", "Regulation and AI Risk",
  "AI Rights / Welfare", "Recursive Self-Improvement", "Intelligence explosion", "Open Source AI", "Politics",
  "AI Arms Race", "Moratorium", "AI Safety Public Materials", "Negotiation",
  "Intellectual Progress (Society-Level)", "Government", "Policy", "AI Capabilities",
  "Whole Brain Emulation", "Biology", "Pivotal Acts", "Multipolar Scenarios", "AI Persuasion", "Automation"]);
const NEUTRAL_TAGS = new Set(["AI", "AI Risk", "Superintelligence", "Scaling Laws", "Newsletters", "Fiction", "Fiction (Topic)", "Community", "Humor", "Poetry", "Art",
  "Music", "Narratives (stories)", "Rationality", "World Modeling", "World Optimization", "Practical", "Site Meta",
  "Language Models (LLMs)", "GPT", "ChatGPT", "OpenAI", "Anthropic (org)", "DeepMind", "Redwood Research",
  "MATS Program", "AI Safety Camp", "Refine", "Aether", "Interviews", "Podcasts", "Book Reviews / Media Reviews",
  "Distillation & Pedagogy", "Exercises / Problem-Sets"]);
const FALLBACK_TOPICS: [RegExp, TopicKey][] = [
  [/decision theory|acausal|anthropic|counterfactual|logic|math|philosoph|programming|space|astronomy|game theory|probability|sleeping beauty/i, "modeling"],
  [/machine learning|ai oversight|alignment|value learning|phenomenolog|consciousness|ontology/i, "ai safety"],
  [/covid|government|vaccin|policy/i, "optimization"],
  [/rationaliz|heuristics|bias|priming|metaethic|ethics|moral|murphyjitsu|technique/i, "rationality"],
  [/fiction|humor/i, "other"],
];

function sequenceTopic(title: string, posts: LibraryPost[], tagOf: (id: string) => LibraryTag | undefined): TopicKey {
  const tags = posts.map(p => p.tagIds.map(tagOf).filter((t): t is LibraryTag => !!t));
  const fiction = tags.filter(ts => ts.some(t => /^Fiction/.test(t.name))).length;
  if (posts.length && fiction / posts.length >= .5) return "other";
  const core = new Map<string, number>(), all = new Map<string, number>();
  for (const ts of tags) for (const t of ts) {
    if (t.core) core.set(t.name, (core.get(t.name) ?? 0) + 1);
    all.set(t.name, (all.get(t.name) ?? 0) + 1);
  }
  const top = [...core].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (top === "AI") {
    let s = 0, t = 0;
    for (const ts of tags) {
      if (ts.some(x => STRATEGY_TAGS.has(x.name))) s++;
      if (ts.some(x => !STRATEGY_TAGS.has(x.name) && !NEUTRAL_TAGS.has(x.name) && !x.core)) t++;
    }
    return s > t && s > 0 ? "ai strategy" : "ai safety";
  }
  if (top && CORE_TOPICS[top]) return CORE_TOPICS[top];
  const tagText = [...all].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n]) => n).join(" ") + " " + title;
  return FALLBACK_TOPICS.find(([re]) => re.test(tagText))?.[1] ?? "modeling";
}

const cloudinaryImage = (publicId: string, transforms: string) => `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/${transforms}/${publicId}`;
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
export const flatPosts = (ns: AtlasNode[]): AtlasNode[] => ns.flatMap(n => n.children ? flatPosts(n.children) : [n]);

// ---------- the pool ----------
export function buildPool(data: LibraryData, all: LibraryAllPosts | null): Map<string, AtlasNode> {
  const items = new Map<string, AtlasNode>();
  const users = { ...data.users, ...all?.users };
  const tags = { ...data.tags, ...all?.tags };
  const tagOf = (id: string): LibraryTag | undefined => tags[id];
  const userOf = (id: string | null) => (id && users[id]) || null;
  const winnerOf = (id: string): Winner | null => {
    const w = data.reviewWinners[id];
    return w ? { year: w.reviewYear, category: w.category, ranking: w.reviewRanking, order: w.curatedOrder ?? Infinity,
      art: winnerArt(w.splashArtImageUrl, w.coordinates) } : null;
  };
  const postUrl = (p: LibraryPost) => `/posts/${p._id}/${p.slug}`;

  const postItem = (p: LibraryPost, sources: SourceKey[]) => {
    const id = "p:" + p._id, have = items.get(id);
    if (have) { sources.forEach(s => have.sources!.add(s)); return have; }
    const winner = winnerOf(p._id);
    const it: AtlasNode = { id, kind: "post", postId: p._id, title: p.title, url: postUrl(p), author: userOf(p.userId),
      minutes: Math.max(1, p.readTimeMinutes || 1), karma: Math.max(1, p.baseScore), score: p.baseScore,
      date: p.postedAt, year: p.postedAt ? +p.postedAt.slice(0, 4) : null,
      topic: postTopic(p.tagIds.map(t => tagOf(t)?.name).filter((n): n is string => !!n), winner),
      winner, curatedAt: p.curatedDate, sources: new Set(sources), img: winner?.art ?? null };
    if (winner) it.sources!.add("bolw");
    if (it.curatedAt) it.sources!.add("curatedPosts");
    items.set(id, it);
    return it;
  };

  // Posts: the review winners always (they're few), all posts once loaded.
  for (const id of Object.keys(data.reviewWinners)) {
    const p = data.posts[id];
    if (p) postItem(p, ["bolw"]);
  }
  if (all) for (const p of all.posts) postItem(p, ["everything"]).sources!.add("everything");

  // Works: curated and community sequences, and the core collections as single works.
  const workChildren = (id: string, topic: TopicKey, chapters: { title: string | null, posts: LibraryPost[] }[]): AtlasNode[] => {
    let i = 0;
    const post = (p: LibraryPost): AtlasNode => {
      const winner = winnerOf(p._id);
      return { id: `${id}/p:${p._id}:${i++}`, kind: "post", title: p.title, url: postUrl(p), postId: p._id, author: userOf(p.userId),
        minutes: Math.max(1, p.readTimeMinutes || 1), karma: Math.max(1, p.baseScore), score: p.baseScore, date: p.postedAt,
        year: p.postedAt ? +p.postedAt.slice(0, 4) : null, topic, winner, img: winner?.art ?? null };
    };
    const kids = chapters.filter(c => c.posts.length);
    if (kids.length > 1 || kids[0]?.title)
      return kids.map((c, ci) => ({ id: `${id}/c:${ci}`, kind: "chapter", title: c.title || `Part ${ci + 1}`, topic, children: c.posts.map(post) }));
    return (kids[0]?.posts ?? []).map(post);
  };
  const work = (node: Omit<AtlasNode, "children" | "minutes" | "karma" | "score" | "date" | "lastDate" | "year" | "lastYear" | "posts">,
    chapters: { title: string | null, posts: LibraryPost[] }[]) => {
    const children = workChildren(node.id, node.topic!, chapters);
    const leaves = flatPosts(children);
    const years = leaves.map(p => p.year).filter((y): y is number => !!y);
    const dates = leaves.map(p => p.date).filter((d): d is string => !!d).sort();
    items.set(node.id, { ...node, children,
      minutes: leaves.reduce((a, p) => a + p.minutes!, 0), karma: leaves.reduce((a, p) => a + p.karma!, 0),
      score: median(leaves.map(p => p.score!)), date: dates[0] ?? null, lastDate: dates.at(-1) ?? null,
      year: years.length ? Math.min(...years) : null, lastYear: years.length ? Math.max(...years) : null,
      posts: leaves.length, winner: null });
  };
  const postsOf = (s: LibrarySequence) => s.chapters.map(c => ({ title: c.title, posts: c.postIds.map(id => data.posts[id]).filter(Boolean) }));
  const sequenceById = new Map(data.sequences.map(s => [s._id, s]));

  for (const c of data.collections) {
    const core = CORE_COLLECTIONS[c.slug];
    if (!core) continue;
    // A collection's books become its chapters.
    const books = c.books.map(b => ({ title: b.title, posts: b.sequenceIds.flatMap(id => {
      const s = sequenceById.get(id);
      return s ? postsOf(s).flatMap(ch => ch.posts) : [];
    }) }));
    const first = sequenceById.get(c.books[0]?.sequenceIds[0] ?? "");
    work({ id: "col:" + c.slug, kind: "collection", title: c.title, url: core.url, author: userOf(first?.userId ?? null),
      topic: core.topic, img: core.imageUrl.replace("upload/", "upload/c_fill,g_auto,w_600,h_380,q_auto,f_auto/"),
      description: core.description, sources: new Set(["core"]) }, books);
  }
  for (const s of data.sequences) {
    if (s.kind === "book" || (s.canonicalCollectionSlug && (CORE_COLLECTIONS[s.canonicalCollectionSlug] || s.canonicalCollectionSlug === "highlights"))) continue;
    const chapters = postsOf(s);
    if (!chapters.some(c => c.posts.length)) continue;
    work({ id: "s:" + s._id, kind: "sequence", title: s.title, url: `/s/${s._id}`, author: userOf(s.userId),
      topic: sequenceTopic(s.title, chapters.flatMap(c => c.posts), tagOf),
      img: s.gridImageId ? cloudinaryImage(s.gridImageId, "c_fill,g_auto,dpr_2,w_600,h_380,q_auto,f_auto") : null,
      banner: s.bannerImageId ? cloudinaryImage(s.bannerImageId, "c_fill,g_auto,w_1200,h_500,q_auto,f_auto") : null,
      description: s.description, sources: new Set([s.kind === "curated" ? "curatedSeq" : "communitySeq"]) }, chapters);
  }
  return items;
}

// ---------- the view: pick, group, sort ----------
export const GROUPS: Record<GroupKey, { label: string }> = {
  topic: { label: "Topic" }, year: { label: "Year" }, author: { label: "Author" }, kind: { label: "Kind" }, none: { label: "None" },
};
/** Each sort runs "down" (largest, best, newest first) or "up" (the reverse). */
export const SORTS: Record<SortKey, { label: string }> = {
  size: { label: "Size" }, karma: { label: "Karma" }, date: { label: "Date" }, rank: { label: "Review rank" },
};
export const AREAS: Record<AreaKey, { label: string, of: (n: AtlasNode) => number }> = {
  time: { label: "Reading time", of: n => n.minutes ?? 1 },
  karma: { label: "Karma", of: n => Math.max(1, n.karma ?? 1) },
  equal: { label: "Equal", of: () => 1 },
};

export function select(items: Map<string, AtlasNode>, sources: Set<SourceKey>): AtlasNode[] {
  const out: AtlasNode[] = [];
  for (const it of items.values()) {
    for (const s of it.sources!) if (sources.has(s)) { out.push(it); break; }
  }
  return out;
}

const time = (d?: string | null) => d ? Date.parse(d) : 0;
export function comparator(sort: SortKey, area: AreaKey, dir: SortDir = "down"): (a: AtlasNode, b: AtlasNode) => number {
  const v = AREAS[area].of;
  const down = {
    size: (a: AtlasNode, b: AtlasNode) => v(b) - v(a) || b.score! - a.score!,
    karma: (a: AtlasNode, b: AtlasNode) => b.score! - a.score!,
    date: (a: AtlasNode, b: AtlasNode) => time(b.lastDate || b.date) - time(a.lastDate || a.date),
    rank: (a: AtlasNode, b: AtlasNode) => (a.winner?.order ?? Infinity) - (b.winner?.order ?? Infinity)
      || (a.winner?.ranking ?? 1e9) - (b.winner?.ranking ?? 1e9) || b.score! - a.score!,
  }[sort];
  return dir === "up" ? (a, b) => down(b, a) : down;
}

const KIND_GROUPS: [SourceKey, string][] = [["bolw", "Best of LessWrong"], ["curatedPosts", "Curated posts"], ["everything", "Other posts"],
  ["core", "Core collections"], ["curatedSeq", "Curated sequences"], ["communitySeq", "Community sequences"]];

/** The picked items in groups, in the order the grouping wants. */
export function group(picked: AtlasNode[], by: GroupKey, sort: SortKey, sources: Set<SourceKey>, area: AreaKey, dir: SortDir): AtlasNode[] {
  const groups = new Map<string, AtlasNode>();
  const put = (key: string, name: string, extra: Partial<AtlasNode>) => {
    if (!groups.has(key)) groups.set(key, { id: "g:" + key, kind: "group", title: name, children: [], ...extra });
    return groups.get(key)!;
  };
  if (by === "topic") {
    for (const t of TOPICS) put("t:" + t.key, t.name, { hue: t.hue, art: t.art, topic: t.key });
    for (const it of picked) groups.get("t:" + it.topic)!.children!.push(it);
  } else if (by === "year") {
    // Review winners sit in their review year, as on the Best of LessWrong page.
    for (const it of picked) {
      const y = (it.winner && sources.has("bolw") && !sources.has("everything") ? it.winner.year : it.year) ?? "Undated";
      put("y:" + y, String(y), { groupYear: y, hue: "#5f7f6a", art: yearArt(y) }).children!.push(it);
    }
  } else if (by === "author") {
    for (const it of picked) { const n = it.author?.displayName || "Unknown"; put("a:" + n, n, { hue: "#6b6257" }).children!.push(it); }
  } else if (by === "kind") {
    for (const [k, name] of KIND_GROUPS) put("k:" + k, name, { hue: "#5f6f7f" });
    for (const it of picked) {
      const k = KIND_GROUPS.find(([k]) => it.sources!.has(k) && sources.has(k))?.[0] ?? "everything";
      groups.get("k:" + k)!.children!.push(it);
    }
  } else put("all", "Everything selected", { hue: "#5f7f6a" }).children!.push(...picked);

  const cmp = comparator(sort, area, dir);
  const out = [...groups.values()].filter(g => g.children!.length);
  for (const g of out) g.children!.sort(cmp);
  // Years always run from the first on, left to right (a sort orders what is inside a year).
  if (by === "year") out.sort((a, b) => String(a.groupYear) > String(b.groupYear) ? 1 : -1);
  if (by === "author") {
    out.sort((a, b) => b.children!.length - a.children!.length);
    if (out.length > 23) { // the long tail of authors in one group
      const rest = out.splice(23);
      out.push({ id: "g:a:*", kind: "group", title: `${rest.length} more authors`, hue: "#8a8275", children: rest.flatMap(g => g.children!).sort(cmp) });
    }
  }
  return out;
}

/** Squarified treemap (Bruls, Huizing & van Wijk): values (sorted, largest first) → rects. */
export interface Rect { x: number, y: number, w: number, h: number }
export function squarify(values: number[], { x, y, w, h }: Rect): Rect[] {
  const n = values.length, out: Rect[] = new Array(n);
  const total = values.reduce((a, b) => a + b, 0);
  if (!n || total <= 0 || w <= 0 || h <= 0) return values.map(() => ({ x, y, w: 0, h: 0 }));
  const areas = values.map(v => v * (w * h) / total);
  const worst = (s: number, min: number, max: number, side: number) => Math.max((side * side * max) / (s * s), (s * s) / (side * side * min));
  let i = 0;
  while (i < n) {
    const side = Math.min(w, h);
    let sum = areas[i], min = areas[i], max = areas[i], best = worst(sum, min, max, side), j = i + 1;
    while (j < n) {
      const a = areas[j], s = sum + a, mn = Math.min(min, a), mx = Math.max(max, a), r = worst(s, mn, mx, side);
      if (r > best) break;
      best = r; sum = s; min = mn; max = mx; j++;
    }
    if (j === n) sum = Math.max(sum, 1e-9);
    if (w >= h) {
      const cw = j === n ? w : sum / h;
      let yy = y;
      for (let k = i; k < j; k++) { const hh = k === j - 1 ? y + h - yy : areas[k] / cw; out[k] = { x, y: yy, w: cw, h: hh }; yy += hh; }
      x += cw; w -= cw;
    } else {
      const rh = j === n ? h : sum / w;
      let xx = x;
      for (let k = i; k < j; k++) { const ww = k === j - 1 ? x + w - xx : areas[k] / rh; out[k] = { x: xx, y, w: ww, h: rh }; xx += ww; }
      y += rh; h -= rh;
    }
    i = j;
  }
  return out;
}

// ---------- views the server lays out ----------
// With all posts in it ("Everything", "Curated posts"), a view is grouped and sorted on the server, which sends each
// group's first items and loads more as they are shown.

export interface LibraryView {
  sources: Set<SourceKey>
  group: GroupKey
  sort: SortKey
  dir: SortDir
  area: AreaKey
}

export const needsAllPosts = (sources: Set<SourceKey>) => sources.has("everything") || sources.has("curatedPosts");

export function libraryViewQuery(v: LibraryView): string {
  const q = new URLSearchParams({ s: [...v.sources].sort().join(","), g: v.group, o: v.sort, d: v.dir, a: v.area });
  return q.toString();
}

export function parseLibraryViewQuery(q: URLSearchParams): LibraryView | null {
  const sources = (q.get("s") ?? "").split(",").filter((k): k is SourceKey => SOURCES.some(s => s.key === k));
  const g = q.get("g"), o = q.get("o"), a = q.get("a");
  if (!sources.length || !g || !(g in GROUPS) || !o || !(o in SORTS) || !a || !(a in AREAS)) return null;
  return { sources: new Set(sources), group: g as GroupKey, sort: o as SortKey, dir: q.get("d") === "up" ? "up" : "down", area: a as AreaKey };
}

export function toViewItem(n: AtlasNode): LibraryViewItem {
  if (n.kind === "sequence" || n.kind === "collection") return { kind: n.kind, id: n.id };
  return { kind: "post", id: n.id, postId: n.postId!, title: n.title, url: n.url!, author: n.author ?? null, minutes: n.minutes!,
    karma: n.karma!, score: n.score!, date: n.date ?? null, year: n.year ?? null, topic: n.topic!,
    winner: n.winner ? { ...n.winner, order: Number.isFinite(n.winner.order) ? n.winner.order : null } : null,
    curatedAt: n.curatedAt ?? null, img: n.img ?? null, sources: [...n.sources ?? []] };
}

/** A card the server sent, as a node: a post made from what came; a work, the page's own (it has their contents). */
export function fromViewItem(item: LibraryViewItem, works: Map<string, AtlasNode>): AtlasNode | null {
  if (item.kind !== "post") return works.get(item.id) ?? null;
  return { ...item, topic: item.topic as TopicKey, sources: new Set(item.sources as SourceKey[]),
    winner: item.winner ? { ...item.winner, order: item.winner.order ?? Infinity } : null };
}
