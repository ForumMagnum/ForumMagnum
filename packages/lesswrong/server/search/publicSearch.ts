import { GraphQLError } from "graphql";
import difference from "lodash/difference";
import intersection from "lodash/intersection";
import keyBy from "lodash/keyBy";
import truncate from "lodash/truncate";
import uniq from "lodash/uniq";
import { loadByIds } from "@/lib/loaders";
import { maxSearchFilterIds, type SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { accessFilterMultiple } from "@/lib/utils/schemaUtils";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { captureException } from "@/lib/sentryWrapper";
import { embeddingChunks } from "@/server/contentEmbeddings";
import type { EmbeddedCollectionName, PostAndCommentSearchParams } from "@/server/repos/postAndCommentSearch";
import { findTitleOrAuthorMatches, mergeRankings, searchByMeaning, type SemanticMatch, titleOrAuthorMatchDepth } from "@/server/search/combinedRanking";
import { indexNameToConfig } from "@/server/search/elastic/ElasticConfig";
import type { NegativeKarmaPosts } from "@/server/search/elastic/ElasticQuery";
import { readSearch } from "@/server/search/elastic/ElasticSearchReading";
import type { SearchResult } from "@/server/search/elastic/SearchResult";
import { getSearchService } from "@/server/search/searchRequest";
import { htmlToTextDefault } from "@/lib/htmlToText";

export type SearchMode = "hybrid" | "keyword" | "semantic";
const searchModes: SearchMode[] = ["hybrid", "keyword", "semantic"];

export type SearchResultType = Lowercase<SearchIndexCollectionName>;
export const searchResultTypes: SearchResultType[] = ["posts", "comments", "tags", "users", "sequences"];

const maxQueryLength = 1000;
const maxElasticsearchDepth = 10_000;
const maxSemanticSearchDepth = 500;
const semanticSnippetLength = 300;

const embeddedCollections: EmbeddedCollectionName[] = ["Posts", "Comments"];

const typesWithoutAuthors: SearchResultType[] = ["tags"];
const typesWithoutTags: SearchResultType[] = ["users", "sequences"];
const typesWithoutEmbeddings: SearchResultType[] = ["tags", "users", "sequences"];

export const semanticSearchUnavailableCode = "SEMANTIC_SEARCH_UNAVAILABLE";

export interface PublicSearchFilters {
  mode?: SearchMode | null;
  types?: SearchResultType[] | null;
  authorSlugs?: string[] | null;
  tagSlugs?: string[] | null;
  after?: Date | null;
  before?: Date | null;
  includeNegativeKarma?: boolean | null;
}

interface ResolvedSearchFilters {
  mode: SearchMode;
  types: SearchResultType[];
  params: SearchFilterParams;
  negativeKarmaPosts: NegativeKarmaPosts;
}

interface PublicSearchPage {
  query: string;
  limit: number;
  offset: number;
}

export interface PublicSearchResult {
  type: SearchResultType;
  snippet: string | null;
  post?: Partial<DbPost>;
  comment?: Partial<DbComment>;
  tag?: Partial<DbTag>;
  user?: Partial<DbUser>;
  sequence?: Partial<DbSequence>;
  hit: SearchDocument;
}

interface PublicSearchResults {
  results: PublicSearchResult[];
  /** The number of keyword matches, or null if there was no keyword search */
  totalCount: number | null;
  semanticSearchFailed: boolean;
}

interface RankedDocument {
  type: SearchResultType;
  id: string;
  hit?: SearchDocument;
  semanticMatch?: SemanticMatch;
}

interface RankedDocuments {
  ranking: RankedDocument[];
  totalCount: number | null;
  semanticSearchFailed: boolean;
}

export function searchInputError(message: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT", noSentryCapture: true } });
}

export function parseSearchMode(value?: string | null): SearchMode {
  if (!value) return "hybrid";
  const mode = searchModes.find(searchMode => searchMode === value.toLowerCase());
  if (!mode) {
    throw searchInputError(`Unknown mode "${value}". Valid modes: ${searchModes.join(", ")}.`);
  }
  return mode;
}

/** JavaScript reads dates like 2022-02-31 as a day in the next month */
function isCalendarDate(day: string): boolean {
  const date = new Date(day);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
}

export function parseSearchDate(name: string, value?: string | null): Date | null {
  if (!value) return null;
  const hasTimeWithoutOffset = value.includes("T") && !/(Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const date = new Date(hasTimeWithoutOffset ? `${value}Z` : value);
  const hasValidFormat = /^\d{4}-\d{2}-\d{2}(T.+)?$/.test(value);
  if (!hasValidFormat || Number.isNaN(date.getTime()) || !isCalendarDate(value.slice(0, 10))) {
    throw searchInputError(`Invalid ${name} date "${value}". Use YYYY-MM-DD or a full ISO 8601 time.`);
  }
  return date;
}

async function getAuthorId(slug: string, { Users }: ResolverContext): Promise<string> {
  const user = await Users.findOne({ slug }) ?? await Users.findOne({ oldSlugs: slug });
  if (!user) {
    throw searchInputError(`Unknown author "${slug}". Use the slug from the author's profile URL, /users/{slug}.`);
  }
  return user._id;
}

async function getTagId(slug: string, { Tags }: ResolverContext): Promise<string> {
  const tag = await Tags.findOne({ slug, deleted: false }) ?? await Tags.findOne({ oldSlugs: slug, deleted: false });
  if (!tag) {
    throw searchInputError(`Unknown tag "${slug}". Use the slug from the wikitag's URL, /w/{slug}.`);
  }
  return tag._id;
}

function getSearchableTypes({ mode, types, authorSlugs, tagSlugs }: PublicSearchFilters): SearchResultType[] {
  const withoutAuthors = authorSlugs?.length ? typesWithoutAuthors : [];
  const withoutTags = tagSlugs?.length ? typesWithoutTags : [];
  const withoutEmbeddings = mode === "semantic" ? typesWithoutEmbeddings : [];
  const invalidForAuthors = intersection(types, withoutAuthors);
  if (invalidForAuthors.length) {
    throw searchInputError(`The author filter can't be used when searching for ${invalidForAuthors.join(" or ")}.`);
  }
  const invalidForTags = intersection(types, withoutTags);
  if (invalidForTags.length) {
    throw searchInputError(`The tag filter can't be used when searching for ${invalidForTags.join(" or ")}.`);
  }
  const invalidForSemanticSearch = intersection(types, withoutEmbeddings);
  if (invalidForSemanticSearch.length) {
    throw searchInputError(`Semantic mode only finds posts and comments, so it can't be used when searching for ${invalidForSemanticSearch.join(" or ")}.`);
  }
  return types?.length ? uniq(types) : difference(searchResultTypes, withoutAuthors, withoutTags, withoutEmbeddings);
}

export async function resolveSearchFilters(filters: PublicSearchFilters, context: ResolverContext): Promise<ResolvedSearchFilters> {
  const { authorSlugs, tagSlugs, after, before } = filters;
  if (Math.max(authorSlugs?.length ?? 0, tagSlugs?.length ?? 0) > maxSearchFilterIds) {
    throw searchInputError(`At most ${maxSearchFilterIds} authors and ${maxSearchFilterIds} tags can be given.`);
  }
  if (after && before && after >= before) {
    throw searchInputError("The after date must be earlier than the before date.");
  }
  const types = getSearchableTypes(filters);
  const [authorIds, tagIds] = await Promise.all([
    Promise.all((authorSlugs ?? []).map(slug => getAuthorId(slug, context))),
    Promise.all((tagSlugs ?? []).map(slug => getTagId(slug, context))),
  ]);
  return {
    mode: filters.mode ?? "hybrid",
    types,
    params: {
      authorIds,
      tagIds,
      publishedAfter: after?.getTime(),
      publishedBefore: before ? before.getTime() - 1 : undefined,
      af: context.forumType === "AlignmentForum" ? true : undefined,
    },
    negativeKarmaPosts: filters.includeNegativeKarma ? "show" : "hide",
  };
}

async function searchByKeyword(
  { types, params, negativeKarmaPosts }: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
): Promise<SearchResult> {
  return await getSearchService().runUnifiedQuery({
    indexName: types.join(","),
    params: { ...params, query, hitsPerPage: limit, highlightPreTag: "", highlightPostTag: "" },
  }, { offset, negativeKarmaPosts });
}

function hitToRankedDocument(hit: SearchDocument): RankedDocument {
  const type = searchResultTypes.find(resultType => resultType === hit._index);
  if (!type) throw new Error(`Unexpected search index: ${hit._index}`);
  return { type, id: hit._id, hit };
}

function semanticMatchToRankedDocument(semanticMatch: SemanticMatch): RankedDocument {
  const type = semanticMatch.collectionName === "Posts" ? "posts" : "comments";
  return { type, id: semanticMatch.documentId, semanticMatch };
}

const documentKey = ({ type, id }: RankedDocument) => `${type}:${id}`;

async function rankByKeyword(filters: ResolvedSearchFilters, page: PublicSearchPage): Promise<RankedDocuments> {
  const { hits, nbHits } = await searchByKeyword(filters, page);
  return { ranking: hits.map(hitToRankedDocument), totalCount: nbHits, semanticSearchFailed: false };
}

function reportSemanticSearchFailure(error: unknown): null {
  // eslint-disable-next-line no-console
  console.error("Semantic search failed", error);
  captureException(error);
  return null;
}

function getSemanticSearchParams({ types, params, negativeKarmaPosts }: ResolvedSearchFilters): PostAndCommentSearchParams {
  return {
    collectionNames: embeddedCollections.filter(name => types.some(type => type === name.toLowerCase())),
    filters: params,
    includeNegativeKarma: negativeKarmaPosts === "show",
  };
}

async function rankByMeaning(
  filters: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
  context: ResolverContext,
): Promise<RankedDocuments> {
  const matches = await searchByMeaning(query, getSemanticSearchParams(filters), context, offset + limit)
    .catch(reportSemanticSearchFailure);
  if (!matches) {
    throw new GraphQLError("Search by meaning isn't working right now. Use keyword mode, or try again later.", {
      extensions: { code: semanticSearchUnavailableCode, noSentryCapture: true },
    });
  }
  const ranking = matches.slice(offset, offset + limit).map(semanticMatchToRankedDocument);
  return { ranking, totalCount: null, semanticSearchFailed: false };
}

async function rankByKeywordAndMeaning(
  filters: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
  context: ResolverContext,
): Promise<RankedDocuments> {
  const keywordLimit = Math.max(offset + limit, titleOrAuthorMatchDepth);
  const [{ hits, nbHits }, semanticMatches] = await Promise.all([
    searchByKeyword(filters, { query, limit: keywordLimit, offset: 0 }),
    searchByMeaning(query, getSemanticSearchParams(filters), context).catch(reportSemanticSearchFailure),
  ]);

  const keywordDocuments = keyBy(hits.map(hitToRankedDocument), documentKey);
  const semanticDocuments = keyBy((semanticMatches ?? []).map(semanticMatchToRankedDocument), documentKey);
  const titleOrAuthorMatches = findTitleOrAuthorMatches(query, hits).map(hitToRankedDocument).map(documentKey);
  const merged = mergeRankings(Object.keys(semanticDocuments), Object.keys(keywordDocuments));
  const ranking = uniq([...titleOrAuthorMatches, ...merged])
    .slice(offset, offset + limit)
    .map(key => ({ ...semanticDocuments[key], ...keywordDocuments[key] }));
  return { ranking, totalCount: nbHits, semanticSearchFailed: !semanticMatches };
}

function idsOfType(type: SearchResultType, ranking: RankedDocument[]): string[] {
  return ranking.filter(result => result.type === type).map(({ id }) => id);
}

async function loadVisibleDocuments<N extends SearchIndexCollectionName>(collectionName: N, type: Lowercase<N>, ranking: RankedDocument[], context: ResolverContext) {
  const documents = await loadByIds(context, collectionName, idsOfType(type, ranking));
  return keyBy(await accessFilterMultiple(context.currentUser, collectionName, documents, context), "_id");
}

/** Results found only by their meaning don't come with the document from the search index */
async function loadMissingHits(ranking: RankedDocument[], { repos }: ResolverContext): Promise<Record<string, SearchDocument>> {
  const withoutHits = ranking.filter(({ hit }) => !hit);
  if (!withoutHits.length) return {};
  const [posts, comments] = await Promise.all([
    repos.posts.getSearchDocumentsByIds(idsOfType("posts", withoutHits)),
    repos.comments.getSearchDocumentsByIds(idsOfType("comments", withoutHits)),
  ]);
  return keyBy([...posts, ...comments], "_id");
}

function getKeywordSnippet(hit: SearchDocument): string | null {
  const snippet: string | undefined = hit._snippetResult?.[indexNameToConfig(hit._index).snippet]?.value;
  return snippet ? htmlToTextDefault(snippet).replace(/\s+/g, " ").trim() : null;
}

function getSemanticSnippet(hit: SearchDocument, { chunk }: SemanticMatch): string | null {
  const chunks = embeddingChunks(hit.body);
  // An edited document can be found by the embeddings of its previous text
  const text = chunks[chunk] ?? chunks[0];
  return text ? truncate(text.replace(/\s+/g, " "), { length: semanticSnippetLength, separator: " " }) : null;
}

async function loadResults(ranking: RankedDocument[], context: ResolverContext): Promise<PublicSearchResult[]> {
  const [posts, comments, tags, users, sequences, missingHits] = await Promise.all([
    loadVisibleDocuments("Posts", "posts", ranking, context),
    loadVisibleDocuments("Comments", "comments", ranking, context),
    loadVisibleDocuments("Tags", "tags", ranking, context),
    loadVisibleDocuments("Users", "users", ranking, context),
    loadVisibleDocuments("Sequences", "sequences", ranking, context),
    loadMissingHits(ranking, context),
  ]);
  const results = ranking.map(({ type, id, hit: keywordHit, semanticMatch }): PublicSearchResult | null => {
    const hit = keywordHit ?? missingHits[id];
    if (!hit) return null;
    const snippet = !keywordHit && semanticMatch ? getSemanticSnippet(hit, semanticMatch) : getKeywordSnippet(hit);
    const shared = { hit, snippet };
    switch (type) {
      case "posts": return posts[id] ? { type, post: posts[id], ...shared } : null;
      case "comments": return comments[id] ? { type, comment: comments[id], ...shared } : null;
      case "tags": return tags[id] ? { type, tag: tags[id], ...shared } : null;
      case "users": return users[id] ? { type, user: users[id], ...shared } : null;
      case "sequences": return sequences[id] ? { type, sequence: sequences[id], ...shared } : null;
    }
  });
  return filterNonnull(results);
}

function trimQuery(query: string): string {
  const trimmedQuery = query.trim();
  if (!trimmedQuery || trimmedQuery.length > maxQueryLength) {
    throw searchInputError(`The search text must be between 1 and ${maxQueryLength} characters.`);
  }
  return trimmedQuery;
}

/** Hybrid mode only uses keywords for quoted phrases, operators, pasted links and IDs, and types without embeddings */
function getModeForQuery({ mode, types }: ResolvedSearchFilters, query: string): SearchMode {
  if (mode !== "hybrid") return mode;
  const reading = readSearch(query);
  const isPlainText = reading.t === "Text" && !reading.pastedId;
  return isPlainText && difference(types, typesWithoutEmbeddings).length ? "hybrid" : "keyword";
}

function rankDocuments(
  mode: SearchMode,
  filters: ResolvedSearchFilters,
  page: PublicSearchPage,
  context: ResolverContext,
): Promise<RankedDocuments> {
  switch (mode) {
    case "hybrid": return rankByKeywordAndMeaning(filters, page, context);
    case "keyword": return rankByKeyword(filters, page);
    case "semantic": return rankByMeaning(filters, page, context);
  }
}

export async function runPublicSearch(
  filters: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
  context: ResolverContext,
): Promise<PublicSearchResults> {
  const page = { query: trimQuery(query), limit, offset };
  const mode = getModeForQuery(filters, page.query);
  const maxDepth = mode === "keyword" ? maxElasticsearchDepth : maxSemanticSearchDepth;
  if (offset + limit > maxDepth) {
    throw searchInputError(`Only the first ${maxDepth} results can be fetched. Narrow the search with filters instead.`);
  }

  const { ranking, totalCount, semanticSearchFailed } = await rankDocuments(mode, filters, page, context);
  return { results: await loadResults(ranking, context), totalCount, semanticSearchFailed };
}
