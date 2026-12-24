import { GraphQLError } from "graphql";
import LRU from "lru-cache";
import chunk from "lodash/chunk";
import keyBy from "lodash/keyBy";
import orderBy from "lodash/orderBy";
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
  { types, params, exclusions, includeNegativeKarma }: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
): Promise<SearchRanking> {
  const { hits, nbHits } = await getSearchService().runUnifiedQuery({
    indexName: types.join(","),
    params: { ...params, query, hitsPerPage: limit, highlightPreTag: "", highlightPostTag: "" },
  }, { offset, exclusions, includeNegativeKarma });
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
  { types, params, exclusions, includeNegativeKarma }: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
  context: ResolverContext,
): Promise<SearchMatch[]> {
  const { model, embeddings } = await cachedPromise(queryEmbeddings, query, () => embedSearchQuery(query));
  const searchedCollections = types.map(indexToCollectionName);
  const depth = Math.ceil((offset + limit) / karmaGroupSize) * karmaGroupSize;
  const nearest = await context.repos.contentEmbeddings.nearest({
    collectionNames: embeddedCollectionNames.filter(name => searchedCollections.includes(name)),
    filters: params,
    exclusions,
    includeNegativeKarma: includeNegativeKarma === true,
  }, model, embeddings, depth);

  const karma = await loadKarma(nearest, context);
  const ranked = chunk(nearest, karmaGroupSize).flatMap(group => orderBy(group, ({ collectionName, documentId, distance }) => {
    const karmaBonus = semanticSearchSettings[collectionName].karmaWeight * Math.log(1 + Math.max(0, karma.get(documentId) ?? 0));
    return 1 - distance + karmaBonus;
  }, "desc"));
  return ranked.slice(offset, offset + limit).map(({ collectionName, documentId, chunk: closestChunk }) => (
    { collectionName, id: documentId, closestChunk }
  ));
}

async function rankByMeaning(filters: ResolvedSearchFilters, page: PublicSearchPage, context: ResolverContext): Promise<SearchRanking> {
  try {
    return { matches: await findByMeaning(filters, page, context), totalCount: null };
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
  { query, limit, offset }: PublicSearchPage,
  context: ResolverContext,
): Promise<SearchRanking> {
  const keywordDepth = Math.max(offset + limit, topKeywordMatchCount);
  const [keywordRanking, semanticRanking] = await Promise.all([
    rankByKeyword(filters, { query, limit: keywordDepth, offset: 0 }),
    rankByMeaning(filters, { query, limit: topSemanticMatchCount, offset: 0 }, context).catch(() => null),
  ]);
  const matches = mergeMatches(query, semanticRanking?.matches ?? [], keywordRanking.matches);
  return {
    matches: matches.slice(offset, offset + limit),
    totalCount: keywordRanking.totalCount,
    notice: semanticRanking ? undefined : "Search by meaning isn't working right now, so these are keyword results only.",
  };
}

interface SearchModeSpecification {
  rank: (filters: ResolvedSearchFilters, page: PublicSearchPage, context: ResolverContext) => Promise<SearchRanking>;
  maxDepth: number;
}

export type SearchMode = "hybrid" | "keyword" | "semantic";

export const searchModes: Record<SearchMode, SearchModeSpecification> = {
  hybrid: { rank: rankByKeywordAndMeaning, maxDepth: 500 },
  keyword: { rank: rankByKeyword, maxDepth: 10_000 },
  semantic: { rank: rankByMeaning, maxDepth: 500 },
};

/** Loads the documents of the matches that were only found by meaning, in the form they have in the search index */
export async function loadSearchDocuments(matches: SearchMatch[], { repos }: ResolverContext): Promise<Record<string, SearchDocument>> {
  const documents = await Promise.all(embeddedCollectionNames.map(collectionName => {
    const ids = matches.filter(match => match.collectionName === collectionName && !match.hit).map(({ id }) => id);
    return ids.length ? semanticSearchSettings[collectionName].getSearchDocuments(ids, repos) : [];
  }));
  return keyBy(documents.flat(), "_id");
}
