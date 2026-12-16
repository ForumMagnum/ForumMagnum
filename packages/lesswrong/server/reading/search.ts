import { randomUUID } from "node:crypto";
import { getCache } from "@vercel/functions";
import chunk from "lodash/chunk";
import { z } from "zod";
import type { WritingPopulation } from "@/lib/search/searchFilters";
import { searchMode, type SearchItem } from "@/lib/researchApi";
import { measureBackend } from "@/server/perfMetrics";
import { getSearchService } from "@/server/search/searchRequest";
import type { KeywordCandidate } from "@/server/search/elastic/ElasticService";
import type { DirectorySearch, KeywordSearch, WritingSearch } from "@/server/search/elastic/ElasticAdditiveRanking";
import { semanticExcerpt } from "@/server/search/researchEmbeddings";
import { getEmbeddingsFromApi, VOYAGE_MODEL } from "@/server/voyage/client";
import { fingerprint, makeCursor, readCursor } from "./cursor";
import { documentCounts, matchesFilters, resolveFilters } from "./filters";
import { projectEntry, readDirectoryEntry } from "./directory";
import { resolveDocument } from "./references";
import { projectDocument, researchReviewCutoff, type PublicDocument, type ReadingContext } from "./documents";

// Elasticsearch returns the string "-Infinity" for missing scores on a descending double sort.
const position = z.tuple([z.union([z.number(), z.literal("-Infinity")]).nullable(), z.string().max(512), z.string().max(256)]);

interface Match {
  doc: PublicDocument
  excerpt?: string
  chunk?: number
}

async function present(hit: Match, item: SearchItem, context: ReadingContext) {
  const metadata = await projectDocument(hit.doc, item.fields, context);
  if (item.fields && !item.fields.includes("match")) return metadata;
  if (hit.excerpt) return {...metadata, match: {method: "keyword", excerpt: hit.excerpt}};
  if (hit.chunk === undefined) return metadata;
  const excerpt = await semanticExcerpt(hit.doc, hit.chunk, context);
  return {...metadata, match: excerpt ? {method: "semantic", excerpt} : undefined};
}

async function checkWriting(candidate: KeywordCandidate, input: WritingSearch, context: ReadingContext) {
  const ref = (candidate.collection === "Posts" ? "post:" : "comment:") + candidate.id;
  const doc = await resolveDocument(ref, context);
  if (!doc || !candidate.revision || doc.revision !== candidate.revision ||
      (candidate.collection === "Posts" && doc.title !== candidate.title) ||
      candidate.postedAt === undefined || doc.postedAt.getTime() !== Math.floor(candidate.postedAt) ||
      ((input.sort === "karma" || input.karmaAbove !== undefined) && (candidate.karma ?? null) !== doc.karma) ||
      !await matchesFilters(doc, input, context.db)) return null;
  return {doc, excerpt: candidate.excerpt};
}

const directoryKinds = {Users: "user", Tags: "tag", Sequences: "sequence"} as const;

async function checkEntry(candidate: KeywordCandidate, input: DirectorySearch, {db}: ReadingContext) {
  const {collection, id} = candidate;
  if (collection === "Posts" || collection === "Comments") throw new Error("Unexpected directory hit");
  const doc = await readDirectoryEntry(directoryKinds[collection], id, db);
  if (!doc || doc.title !== candidate.title) return null;
  if (collection === "Users" && (await db.loaders.Users.load(id)).hideFromPeopleDirectory) return null;
  return doc;
}

async function keywordMatches<T extends KeywordSearch, Hit>(
  input: T, context: ReadingContext,
  check: (candidate: KeywordCandidate, input: T, context: ReadingContext) => Promise<Hit | null>,
) {
  const hits: Hit[] = [];
  let after = input.after;
  let lastVisible: KeywordSearch["after"];
  let incomplete = false;
  const maxPages = Math.ceil(input.limit / 100) + 4;
  for (let page = 0; page < maxPages; page++) {
    const size = Math.min(101, Math.max(10, input.limit - hits.length + 1));
    const candidates = await getSearchService().searchKeyword({...input, after, limit: size});
    const checked = await Promise.all(candidates.map(candidate => check(candidate, input, context)));
    for (const [index, hit] of checked.entries()) {
      if (hit) {
        if (hits.length === input.limit) return {hits, incomplete, next: lastVisible};
        hits.push(hit);
        lastVisible = candidates[index].position;
      } else {
        incomplete = true;
      }
      after = candidates[index].position;
    }
    if (candidates.length < size) return {hits, incomplete};
  }
  return {hits, incomplete: true, next: lastVisible};
}

function pageSize(item: SearchItem) {
  return item.limit ?? (item.result === "counts" ? 500 : 10);
}

async function searchDirectory(item: SearchItem, types: DirectorySearch["types"], context: ReadingContext) {
  if (!item.query) return {status: "invalid", message: "Provide a name or title"};
  const key = fingerprint(["directory", types, item.query, item.result ?? "hits", context.db.forumType]);
  const after = item.cursor ? readCursor(item.cursor, key, position) : undefined;
  if (after === null) return {status: "invalid_cursor"};
  const search: DirectorySearch = {types, query: item.query, sort: "relevance", limit: pageSize(item), after};
  const result = await keywordMatches(search, context, checkEntry);
  const output = item.result === "counts"
    ? {count: result.hits.length}
    : {hits: result.hits.map(entry => projectEntry(entry, item.fields))};
  const nextCursor = result.next ? makeCursor(key, result.next) : undefined;
  return {status: "ok", mode: "keyword", coverage: "indexed", ...output, incomplete: result.incomplete, nextCursor};
}

interface SearchSeed {
  ref: string
  revision: string
}

const candidateCache = getCache({namespace: "lw-semantic-pages", keyHashFunction: key => key});
const vectorCandidates = z.array(z.object({ref: z.string(), revision: z.string(), chunk: z.int().nonnegative()}));
type Candidates = z.infer<typeof vectorCandidates>;

async function cachedCandidates(key: string) {
  try {
    return vectorCandidates.safeParse(await candidateCache.get(key)).data;
  } catch {
    return undefined;
  }
}

async function cacheCandidates(key: string, candidates: Candidates) {
  const rows = candidates.map(({ref, revision, chunk}) => ({ref, revision, chunk}));
  try {
    await candidateCache.set(key, rows, {ttl: 3600});
  } catch {
    // The cursor can still be served by rerunning the search.
  }
}

async function queryVector(text: string | undefined, context: ReadingContext, seed: SearchSeed | null) {
  if (text) return measureBackend("embedding", abortSignal =>
    getEmbeddingsFromApi(text, "query", {timeoutInSeconds: 4, maxRetries: 0, abortSignal}));
  if (!seed) throw new Error("Missing semantic search input");
  const embeddings = await measureBackend("vector", () =>
    context.db.repos.researchEmbeddings.sourceVector(seed.ref, seed.revision, VOYAGE_MODEL));
  return embeddings && {model: VOYAGE_MODEL, embeddings};
}

async function nearestCandidates(input: WritingSearch, context: ReadingContext, seed: SearchSeed | null) {
  const query = await queryVector(input.query, context, seed);
  if (!query) return null;
  const {model, embeddings} = query;
  return measureBackend("vector", () =>
    context.db.repos.researchEmbeddings.nearest(input, model, embeddings, input.limit + 50));
}

async function semanticMatches(input: WritingSearch, context: ReadingContext, seed: SearchSeed | null, cached?: Candidates) {
  const candidates = cached ?? await nearestCandidates(input, context, seed);
  if (!candidates) return null;
  const hits: Match[] = [];
  let incomplete = false;
  for (const group of chunk(candidates, 50)) {
    const docs = await Promise.all(group.map(candidate => resolveDocument(candidate.ref, context)));
    for (const [i, doc] of docs.entries()) {
      const candidate = group[i];
      if (candidate.ref === seed?.ref) continue;
      if (!doc || doc.revision !== candidate.revision || !await matchesFilters(doc, input, context.db)) {
        incomplete = true;
        continue;
      }
      hits.push({doc, chunk: candidate.chunk});
      if (hits.length === input.limit) return {hits, incomplete, candidates};
    }
  }
  return {hits, incomplete, candidates};
}

// A withdrawal or reordering before the offset would silently skip a result.
function prefixHash(matches: Match[], end: number) {
  return fingerprint(matches.slice(0, end).map(hit => hit.doc.ref));
}

function combineRanks(lists: Match[][]) {
  const ranked = new Map<string, Match & {score: number}>();
  for (const list of lists) {
    for (const [index, hit] of list.entries()) {
      const other = ranked.get(hit.doc.ref);
      const score = (other?.score ?? 0) + (1 / (60 + index + 1));
      ranked.set(hit.doc.ref, {...other, ...hit, score});
    }
  }
  return [...ranked.values()].sort((a, b) => b.score - a.score || a.doc.ref.localeCompare(b.doc.ref));
}

function orderMatches(matches: Match[], sort: WritingSearch["sort"]) {
  if (sort === "relevance") return matches;
  return matches.sort(({doc: a}, {doc: b}) => {
    if (sort === "karma") return (b.karma ?? -Infinity) - (a.karma ?? -Infinity) || a.ref.localeCompare(b.ref);
    const delta = a.postedAt.getTime() - b.postedAt.getTime();
    return (sort === "oldest" ? delta : -delta) || a.ref.localeCompare(b.ref);
  });
}

export async function searchDocuments(item: SearchItem, context: ReadingContext) {
  const mode = searchMode(item);
  if (mode !== "semantic" && item.query && (item.query.split('"').length % 2 === 0 || !/[\p{L}\p{N}]/u.test(item.query))) {
    return {status: "invalid", message: "Provide words or balanced quoted phrases"};
  }
  const types = [...new Set(item.types)];
  const directory = types.filter(type => type === "users" || type === "tags" || type === "sequences");
  if (directory.length) return searchDirectory(item, directory, context);
  const selection = await resolveFilters(item, context);
  if (selection.status !== "ok") return selection;
  const sort = item.sort ?? (item.query || item.seedRef ? "relevance" : "newest");
  const population: WritingPopulation = {
    types: types.filter(type => type === "posts" || type === "comments"), filters: selection.filters,
    hideUnreviewedSince: researchReviewCutoff(context.db),
    karmaField: context.db.forumType === "AlignmentForum" ? "publicAfKarma" : "baseScore",
    karmaAbove: item.karmaAbove,
  };
  const search = {...population, query: item.query};
  const excerpts = item.result !== "counts" && !!item.query && (!item.fields || item.fields.includes("match"));
  if (mode === "keyword") {
    const key = fingerprint([mode, search, sort, item.result ?? "hits", item.groupBy, context.db.forumType]);
    const after = item.cursor ? readCursor(item.cursor, key, position) : undefined;
    if (after === null) return {status: "invalid_cursor"};
    const result = await keywordMatches({...search, sort, excerpts, limit: pageSize(item), after}, context, checkWriting);
    const output = item.result === "counts"
      ? await documentCounts(result.hits.map(hit => hit.doc), item.groupBy, context.db)
      : {hits: await Promise.all(result.hits.map(hit => present(hit, item, context)))};
    const nextCursor = result.next ? makeCursor(key, result.next) : undefined;
    return {status: "ok", mode, coverage: "indexed", ...output, incomplete: result.incomplete, nextCursor};
  }

  const topK = item.topK ?? 100;
  const source = item.seedRef ? await resolveDocument(item.seedRef, context) : null;
  const seed = source?.revision ? {ref: source.ref, revision: source.revision} : null;
  if (item.seedRef && !seed) return {status: "unavailable"};
  const key = fingerprint([mode, search, sort, topK, VOYAGE_MODEL, context.db.forumType, seed?.ref, seed?.revision]);
  const cursor = item.cursor ? readCursor(item.cursor, key, z.object({
    offset: z.int().positive().max(topK), scan: z.uuid(), prefix: z.string(),
  })) : undefined;
  if (cursor === null) return {status: "invalid_cursor"};
  const scan = cursor?.scan ?? randomUUID();
  const cacheKey = fingerprint([key, scan]);
  const cached = cursor && await cachedCandidates(cacheKey);
  if (!seed || cached) {
    const indexed = await context.db.ResearchEmbeddings.findOne({
      model: VOYAGE_MODEL, embedding: {$ne: null}, ...(seed && {sourceRef: seed.ref, revisionId: seed.revision}),
    }, {}, {_id: 1});
    if (!indexed) return seed ? {status: "unavailable"}
      : {status: "unavailable", mode, message: "Semantic index unavailable. Use keyword search."};
  }
  const input: WritingSearch = {...search, sort: "relevance", excerpts, limit: topK};
  const [vectorResult, keywordResult] = await Promise.allSettled([
    semanticMatches(input, context, seed, cached),
    mode === "hybrid" ? keywordMatches(input, context, checkWriting) : undefined,
  ]);
  if (vectorResult.status === "rejected") throw vectorResult.reason;
  if (keywordResult.status === "rejected") throw keywordResult.reason;
  const semantic = vectorResult.value;
  if (!semantic) return {status: "unavailable"};
  const lexical = keywordResult.value;
  const selected = lexical ? combineRanks([lexical.hits, semantic.hits]).slice(0, topK) : semantic.hits;
  const ordered = orderMatches(selected, sort);
  const offset = cursor?.offset ?? 0;
  if (cursor && cursor.prefix !== prefixHash(ordered, offset)) return {status: "changed"};
  const end = offset + pageSize(item);
  const page = ordered.slice(offset, end);
  const hits = await Promise.all(page.map(hit => present(hit, item, context)));
  const nextCursor = end < ordered.length ? makeCursor(key, {offset: end, scan, prefix: prefixHash(ordered, end)}) : undefined;
  if (nextCursor && !cached) await cacheCandidates(cacheKey, semantic.candidates);
  const incomplete = process.env.RESEARCH_EMBEDDINGS_READY !== "true" || semantic.incomplete || !!lexical?.incomplete;
  return {status: "ok", mode, coverage: "top_k", topK, hits, incomplete, nextCursor};
}
