import LRU from "lru-cache";
import chunk from "lodash/chunk";
import orderBy from "lodash/orderBy";
import uniq from "lodash/uniq";
import { loadByIds } from "@/lib/loaders";
import { cachedPromise } from "@/lib/utils/asyncUtils";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { embedSearchQuery } from "@/server/contentEmbeddings";
import type { EmbeddedCollectionName, PostAndCommentSearchParams } from "@/server/repos/postAndCommentSearch";
import { distinctContentWords } from "@/server/search/elastic/parseQuery";

const semanticGroupSize = 60;
const scoredKeywordResultCount = 10;
const keywordWeight = 0.5;
const rankOffset = 10;

export const titleOrAuthorMatchDepth = 20;
const maxTitleOrAuthorMatches = 3;

/** Multiplied by the log of a document's karma, and added to its cosine similarity to the query */
const karmaWeights: Record<EmbeddedCollectionName, number> = {
  Posts: 0.02,
  Comments: 0,
};

interface QueryEmbedding {
  model: string;
  embeddings: number[];
}

export interface SemanticMatch {
  collectionName: EmbeddedCollectionName;
  documentId: string;
  chunk: number;
}

const queryEmbeddings = new LRU<string, Promise<QueryEmbedding>>({ maxAge: 60 * 1000, max: 100 });

function karmaBonus(collectionName: EmbeddedCollectionName, karma: number): number {
  return karmaWeights[collectionName] * Math.log(1 + Math.max(0, karma));
}

function documentIdsIn(collectionName: EmbeddedCollectionName, matches: SemanticMatch[]): string[] {
  return matches.filter(match => match.collectionName === collectionName).map(match => match.documentId);
}

async function loadKarma(matches: SemanticMatch[], context: ResolverContext): Promise<Map<string, number>> {
  const [posts, comments] = await Promise.all([
    loadByIds(context, "Posts", documentIdsIn("Posts", matches)),
    loadByIds(context, "Comments", documentIdsIn("Comments", matches)),
  ]);
  return new Map(filterNonnull([...posts, ...comments]).map(({ _id, baseScore }) => [_id, baseScore]));
}

/**
 * Karma only reorders the matches within each group of 60, so that a result has
 * the same place however many are fetched.
 */
export async function searchByMeaning(
  query: string,
  params: PostAndCommentSearchParams,
  context: ResolverContext,
  minimumCount = semanticGroupSize,
): Promise<SemanticMatch[]> {
  const { model, embeddings } = await cachedPromise(queryEmbeddings, query, () => embedSearchQuery(query));
  const count = Math.ceil(minimumCount / semanticGroupSize) * semanticGroupSize;
  const matches = await context.repos.contentEmbeddings.nearest(params, model, embeddings, count);
  const karma = await loadKarma(matches, context);
  return chunk(matches, semanticGroupSize).flatMap(group => orderBy(
    group,
    ({ collectionName, documentId, distance }) => 1 - distance + karmaBonus(collectionName, karma.get(documentId) ?? 0),
    "desc",
  ));
}

/**
 * Returns nothing if there are too many matches for the query to be looking up a particular document.
 * Comments never match, since they have no title: an author's name can't tell apart their many comments.
 */
export function findTitleOrAuthorMatches(query: string, hits: SearchDocument[]): SearchDocument[] {
  const queryWords = distinctContentWords(query);
  if (!queryWords.length) return [];
  const matches = hits.slice(0, titleOrAuthorMatchDepth).filter(({ title, authorDisplayName }) => {
    const words = title ? distinctContentWords(`${title} ${authorDisplayName ?? ""}`) : [];
    return queryWords.every(word => words.includes(word));
  });
  return matches.length <= maxTitleOrAuthorMatches ? matches : [];
}

function scoresByRank(keys: string[], weight: number): Map<string, number> {
  return new Map(keys.map((key, rank) => [key, weight / (rankOffset + rank)]));
}

/** Keyword results beyond the scored ones come last, in their own order */
export function mergeRankings(semanticKeys: string[], keywordKeys: string[]): string[] {
  const semanticScores = scoresByRank(semanticKeys, 1);
  const keywordScores = scoresByRank(keywordKeys.slice(0, scoredKeywordResultCount), keywordWeight);
  const scoredKeys = uniq([...semanticScores.keys(), ...keywordScores.keys()]);
  const ranked = orderBy(scoredKeys, key => (semanticScores.get(key) ?? 0) + (keywordScores.get(key) ?? 0), "desc");
  return uniq([...ranked, ...keywordKeys]);
}
