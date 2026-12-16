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
      !await matchesFilters(doc, input.filters, context.db)) return null;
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
  embeddings: number[]
  model: string
}

async function readSeed(ref: string, context: ReadingContext): Promise<SearchSeed | null> {
  const doc = await resolveDocument(ref, context);
  const revision = doc?.revision;
  if (!revision) return null;
  const embeddings = await measureBackend("vector", () =>
    context.db.repos.researchEmbeddings.sourceVector(doc.ref, revision, VOYAGE_MODEL));
  return embeddings && {ref: doc.ref, revision, embeddings, model: VOYAGE_MODEL};
}

async function semanticMatches(input: WritingSearch, context: ReadingContext, seed: SearchSeed | null) {
  const text = input.query;
  const query = text
    ? await measureBackend("embedding", abortSignal =>
      getEmbeddingsFromApi(text, "query", {timeoutInSeconds: 4, maxRetries: 0, abortSignal}))
    : seed;
  if (!query) throw new Error("Missing semantic search input");
  const {model, embeddings} = query;
  const candidates = await measureBackend("vector", () =>
    context.db.repos.researchEmbeddings.nearest(input, model, embeddings, input.limit + 50));
  const hits: Match[] = [];
  let incomplete = false;
  for (const group of chunk(candidates, 50)) {
    const docs = await Promise.all(group.map(candidate => resolveDocument(candidate.ref, context)));
    for (const [i, doc] of docs.entries()) {
      const candidate = group[i];
      if (candidate.ref === seed?.ref) continue;
      if (!doc || doc.revision !== candidate.revision || !await matchesFilters(doc, input.filters, context.db)) {
        incomplete = true;
        continue;
      }
      hits.push({doc, chunk: candidate.chunk});
      if (hits.length === input.limit) return {hits, incomplete};
    }
  }
  return {hits, incomplete};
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
  const seed = item.seedRef ? await readSeed(item.seedRef, context) : null;
  if (item.seedRef && !seed) return {status: "unavailable"};
  const key = fingerprint([mode, search, sort, topK, VOYAGE_MODEL, context.db.forumType, seed?.ref, seed?.revision]);
  const offset = item.cursor ? readCursor(item.cursor, key, z.int().positive().max(topK)) : 0;
  if (offset === null) return {status: "invalid_cursor"};
  const indexed = seed || await context.db.ResearchEmbeddings.findOne({model: VOYAGE_MODEL, embedding: {$ne: null}}, {}, {_id: 1});
  if (!indexed) return {status: "unavailable", mode, message: "Semantic index unavailable. Use keyword search."};
  const input: WritingSearch = {...search, sort: "relevance", excerpts, limit: topK};
  const [vectorResult, keywordResult] = await Promise.allSettled([
    semanticMatches(input, context, seed),
    mode === "hybrid" ? keywordMatches(input, context, checkWriting) : undefined,
  ]);
  if (vectorResult.status === "rejected") throw vectorResult.reason;
  if (keywordResult.status === "rejected") throw keywordResult.reason;
  const semantic = vectorResult.value;
  const lexical = keywordResult.value;
  const selected = lexical ? combineRanks([lexical.hits, semantic.hits]).slice(0, topK) : semantic.hits;
  const end = offset + pageSize(item);
  const page = orderMatches(selected, sort).slice(offset, end);
  const hits = await Promise.all(page.map(hit => present(hit, item, context)));
  const nextCursor = end < selected.length ? makeCursor(key, end) : undefined;
  const incomplete = process.env.RESEARCH_EMBEDDINGS_READY !== "true" || semantic.incomplete || !!lexical?.incomplete;
  return {status: "ok", mode, coverage: "top_k", topK, hits, incomplete, nextCursor};
}
