import { GraphQLError } from "graphql";
import LRU from "lru-cache";
import chunk from "lodash/chunk";
import difference from "lodash/difference";
import drop from "lodash/drop";
import groupBy from "lodash/groupBy";
import keyBy from "lodash/keyBy";
import orderBy from "lodash/orderBy";
import sortBy from "lodash/sortBy";
import uniq from "lodash/uniq";
import { loadByIds } from "@/lib/loaders";
import { captureException } from "@/lib/sentryWrapper";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { cachedPromise } from "@/lib/utils/asyncUtils";
import { filterNonnull, objectKeys } from "@/lib/utils/typeGuardUtils";
import { embedSearchQuery } from "@/server/contentEmbeddings";
import { embeddedCollections, type EmbeddedCollectionName } from "@/server/repos/embeddedDocuments";
import { indexToCollectionName } from "@/server/search/elastic/ElasticConfig";
import { distinctContentWords } from "@/server/search/elastic/parseQuery";
import type { PublicSearchPage, ResolvedSearchFilters, SearchResultType } from "@/server/search/publicSearch";
import { longDiscussionSize, maxCommentsPerShortDiscussion } from "@/server/search/publicSearchLimits";
import { getSearchService } from "@/server/search/searchRequest";

const topSemanticMatchCount = 60;
const topKeywordMatchCount = 20;
const keywordWeight = 0.35;
const rankOffset = 10;
const maxTitleOrAuthorMatches = 3;

const karmaGroupSize = 60;

export const semanticSearchUnavailableCode = "SEMANTIC_SEARCH_UNAVAILABLE";

interface SemanticSearchSettings {
  /** Multiplied by the log of a document's karma, and added to its cosine similarity to the query */
  karmaWeight: number;
  getSearchDocuments: (ids: string[], repos: Repos) => Promise<SearchDocument[]>;
}

const semanticSearchSettings: Record<EmbeddedCollectionName, SemanticSearchSettings> = {
  Posts: {
    karmaWeight: 0.01,
    getSearchDocuments: (ids, { posts }) => posts.getSearchDocumentsByIds(ids),
  },
  Comments: {
    karmaWeight: 0.02,
    getSearchDocuments: (ids, { comments }) => comments.getSearchDocumentsByIds(ids),
  },
  Tags: {
    karmaWeight: 0,
    getSearchDocuments: (ids, { tags }) => tags.getSearchDocumentsByIds(ids),
  },
};

const embeddedCollectionNames = objectKeys(embeddedCollections);

export function canSearchByMeaning(type: SearchResultType): boolean {
  return indexToCollectionName(type) in embeddedCollections;
}

export interface SearchMatch {
  collectionName: SearchIndexCollectionName;
  id: string;
  /** The document from the search index. Only keyword matches come with one. */
  hit?: SearchDocument;
  /** Which of the document's embedding chunks is closest to the query, if it was found by meaning */
  closestChunk?: number;
}

interface DiscussionMatch extends SearchMatch {
  discussionId: string;
}

interface SearchRanking {
  matches: SearchMatch[];
  /** The number of keyword matches, or null if there was no keyword search */
  totalCount: number | null;
  notice?: string;
}

interface EmbeddedDocument {
  collectionName: EmbeddedCollectionName;
  documentId: string;
}

interface QueryEmbedding {
  model: string;
  embeddings: number[];
}

const queryEmbeddings = new LRU<string, Promise<QueryEmbedding>>({ maxAge: 60 * 1000, max: 100 });

async function rankByKeyword(
  { types, params, includeNegativeKarma }: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
): Promise<SearchRanking> {
  const { hits, nbHits } = await getSearchService().runUnifiedQuery({
    indexName: types.join(","),
    params: { ...params, query, hitsPerPage: limit, highlightPreTag: "", highlightPostTag: "" },
  }, { offset, includeNegativeKarma });
  const matches = hits.map(hit => ({ collectionName: indexToCollectionName(hit._index), id: hit._id, hit }));
  return { matches, totalCount: nbHits };
}

async function loadKarma(documents: EmbeddedDocument[], context: ResolverContext): Promise<Map<string, number>> {
  const loaded = await Promise.all(embeddedCollectionNames.map(collectionName => {
    const ids = documents.filter(document => document.collectionName === collectionName).map(({ documentId }) => documentId);
    return loadByIds(context, collectionName, ids);
  }));
  return new Map(filterNonnull(loaded.flat()).map(({ _id, baseScore }) => [_id, baseScore]));
}

/**
 * Karma only reorders the matches within groups of a fixed size, so that a
 * document has the same place however many are fetched.
 */
async function findByMeaning(
  { types, params, includeNegativeKarma }: ResolvedSearchFilters,
  query: string,
  depth: number,
  context: ResolverContext,
): Promise<SearchMatch[]> {
  const { model, embeddings } = await cachedPromise(queryEmbeddings, query, () => embedSearchQuery(query));
  const searchedCollections = types.map(indexToCollectionName);
  const nearest = await context.repos.contentEmbeddings.nearest({
    collectionNames: embeddedCollectionNames.filter(name => searchedCollections.includes(name)),
    filters: params,
    includeNegativeKarma: includeNegativeKarma === true,
  }, model, embeddings, Math.ceil(depth / karmaGroupSize) * karmaGroupSize);

  const karma = await loadKarma(nearest, context);
  const ranked = chunk(nearest, karmaGroupSize).flatMap(group => orderBy(group, ({ collectionName, documentId, distance }) => {
    const karmaBonus = semanticSearchSettings[collectionName].karmaWeight * Math.log(1 + Math.max(0, karma.get(documentId) ?? 0));
    return 1 - distance + karmaBonus;
  }, "desc"));
  return ranked.map(({ collectionName, documentId, chunk: closestChunk }) => (
    { collectionName, id: documentId, closestChunk }
  ));
}

async function rankByMeaning(filters: ResolvedSearchFilters, query: string, depth: number, context: ResolverContext): Promise<SearchRanking> {
  try {
    return { matches: await findByMeaning(filters, query, depth, context), totalCount: null };
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Semantic search failed", error);
    captureException(error);
    throw new GraphQLError("Search by meaning isn't working right now. Use keyword mode, or try again later.", {
      extensions: { code: semanticSearchUnavailableCode, noSentryCapture: true },
    });
  }
}

/**
 * Returns nothing if there are too many matches for the query to be looking up a particular document.
 * Comments never match, since they have no title: an author's name can't tell apart their many comments.
 */
function findTitleOrAuthorMatches(query: string, keywordMatches: SearchMatch[]): SearchMatch[] {
  const queryWords = distinctContentWords(query);
  if (!queryWords.length) return [];
  const matches = keywordMatches.filter(({ hit }) => {
    const words = hit?.title ? distinctContentWords(`${hit.title} ${hit.authorDisplayName ?? ""}`) : [];
    return queryWords.every(word => words.includes(word));
  });
  return matches.length <= maxTitleOrAuthorMatches ? matches : [];
}

function scoresByRank(matches: SearchMatch[], weight: number): Map<string, number> {
  return new Map(matches.map(({ id }, rank) => [id, weight / (rankOffset + rank)]));
}

/** Keyword matches beyond the top ones come last, in their own order */
function mergeMatches(query: string, semanticMatches: SearchMatch[], keywordMatches: SearchMatch[]): SearchMatch[] {
  const topKeywordMatches = keywordMatches.slice(0, topKeywordMatchCount);
  const semanticScores = scoresByRank(semanticMatches, 1);
  const keywordScores = scoresByRank(topKeywordMatches, keywordWeight);
  const scoredIds = orderBy(
    uniq([...semanticScores.keys(), ...keywordScores.keys()]),
    id => (semanticScores.get(id) ?? 0) + (keywordScores.get(id) ?? 0),
    "desc",
  );

  const titleOrAuthorIds = findTitleOrAuthorMatches(query, topKeywordMatches).map(({ id }) => id);
  const keywordIds = keywordMatches.map(({ id }) => id);
  const semanticMatchesById = keyBy(semanticMatches, "id");
  const keywordMatchesById = keyBy(keywordMatches, "id");
  return uniq([...titleOrAuthorIds, ...scoredIds, ...keywordIds])
    .map(id => ({ ...semanticMatchesById[id], ...keywordMatchesById[id] }));
}

async function rankByKeywordAndMeaning(
  filters: ResolvedSearchFilters,
  query: string,
  depth: number,
  context: ResolverContext,
): Promise<SearchRanking> {
  const keywordDepth = Math.max(depth, topKeywordMatchCount);
  const [keywordRanking, semanticRanking] = await Promise.all([
    rankByKeyword(filters, { query, limit: keywordDepth, offset: 0 }),
    rankByMeaning(filters, query, topSemanticMatchCount, context).catch(() => null),
  ]);
  return {
    matches: mergeMatches(query, semanticRanking?.matches ?? [], keywordRanking.matches),
    totalCount: keywordRanking.totalCount,
    notice: semanticRanking ? undefined : "Search by meaning isn't working right now, so these are keyword results only.",
  };
}

/** A discussion is a top-level comment and all of its replies. A match that isn't a comment is on its own. */
async function addDiscussionIds(matches: SearchMatch[], context: ResolverContext): Promise<DiscussionMatch[]> {
  const commentIds = matches.filter(({ collectionName }) => collectionName === "Comments").map(({ id }) => id);
  const comments = keyBy(filterNonnull(await loadByIds(context, "Comments", commentIds)), "_id");
  return matches.map(match => ({ ...match, discussionId: comments[match.id]?.topLevelCommentId ?? match.id }));
}

async function limitShortDiscussions(matches: DiscussionMatch[], context: ResolverContext): Promise<DiscussionMatch[]> {
  const extraMatches = Object.values(groupBy(matches, "discussionId"))
    .flatMap(discussionMatches => drop(discussionMatches, maxCommentsPerShortDiscussion));
  const topLevelComments = await loadByIds(context, "Comments", uniq(extraMatches.map(({ discussionId }) => discussionId)));
  const shortDiscussionIds = filterNonnull(topLevelComments)
    .filter(({ descendentCount }) => descendentCount + 1 < longDiscussionSize)
    .map(({ _id }) => _id);
  return difference(matches, extraMatches.filter(({ discussionId }) => shortDiscussionIds.includes(discussionId)));
}

function putDiscussionsTogether(matches: DiscussionMatch[]): DiscussionMatch[] {
  const discussionIds = matches.map(({ discussionId }) => discussionId);
  return sortBy(matches, ({ discussionId }) => discussionIds.indexOf(discussionId));
}

/** Ranks at least `depth` matches, if there are that many. A match has the same place at every depth. */
type RankToDepth = (filters: ResolvedSearchFilters, query: string, depth: number, context: ResolverContext) => Promise<SearchRanking>;

/** Ranks deeper when leaving out comments makes the page too short */
async function rankWithDiscussions(
  rankToDepth: RankToDepth,
  filters: ResolvedSearchFilters,
  page: PublicSearchPage,
  context: ResolverContext,
  depth = page.offset + page.limit,
): Promise<SearchRanking> {
  const ranking = await rankToDepth(filters, page.query, depth, context);
  const rankedMatches = await addDiscussionIds(ranking.matches, context);
  const matches = filters.params.authorIds?.length ? rankedMatches : await limitShortDiscussions(rankedMatches, context);

  const pageEnd = page.offset + page.limit;
  if (matches.length < pageEnd && rankedMatches.length >= depth) {
    return rankWithDiscussions(rankToDepth, filters, page, context, depth * 2);
  }
  return { ...ranking, matches: putDiscussionsTogether(matches.slice(page.offset, pageEnd)) };
}

interface SearchModeSpecification {
  rank: (filters: ResolvedSearchFilters, page: PublicSearchPage, context: ResolverContext) => Promise<SearchRanking>;
  maxDepth: number;
}

export type SearchMode = "hybrid" | "keyword" | "semantic";

export const searchModes: Record<SearchMode, SearchModeSpecification> = {
  hybrid: { rank: (...args) => rankWithDiscussions(rankByKeywordAndMeaning, ...args), maxDepth: 500 },
  keyword: { rank: rankByKeyword, maxDepth: 10_000 },
  semantic: { rank: (...args) => rankWithDiscussions(rankByMeaning, ...args), maxDepth: 500 },
};

/** Loads the documents of the matches that were only found by meaning, in the form they have in the search index */
export async function loadSearchDocuments(matches: SearchMatch[], { repos }: ResolverContext): Promise<Record<string, SearchDocument>> {
  const documents = await Promise.all(embeddedCollectionNames.map(collectionName => {
    const ids = matches.filter(match => match.collectionName === collectionName && !match.hit).map(({ id }) => id);
    return ids.length ? semanticSearchSettings[collectionName].getSearchDocuments(ids, repos) : [];
  }));
  return keyBy(documents.flat(), "_id");
}
