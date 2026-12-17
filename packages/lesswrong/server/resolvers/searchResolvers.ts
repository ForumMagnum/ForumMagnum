import gql from "graphql-tag";
import once from "lodash/once";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { searchFilterParamsSchema, type SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { embeddingChunks, embedSearchQuery } from "@/server/contentEmbeddings";
import { indexToCollectionName } from "@/server/search/elastic/ElasticConfig";
import { contentTokens } from "@/server/search/elastic/parseQuery";
import { getSearchService } from "@/server/search/searchRequest";
import { publicHtml, publicResult, visibleAuthorIds, type PublicResult } from "@/server/search/publicSearchResults";

export const searchTypeDefs = gql`
  enum SearchType { Posts Comments Tags Users Sequences }

  """Exactly one document field is populated. Rank starts at one within each list."""
  type SearchHit {
    rank: Int!
    snippet: String
    post: Post
    comment: Comment
    user: User
    tag: Tag
    sequence: Sequence
  }

  type SearchResults {
    keyword: [SearchHit!]
    """Search posts and comments by meaning. Sends the query text to Voyage."""
    vector: [SearchHit!]
    """Fuse keyword and vector ranks. Sends the query text to Voyage."""
    combined: [SearchHit!]
  }

  extend type Query {
    """Search public content. Each ID list matches any of its values. Dates are inclusive."""
    search(
      query: String!
      types: [SearchType!]! = [Posts, Comments, Tags, Users, Sequences]
      authorIds: [String!]
      tagIds: [String!]
      publishedAfter: Date
      publishedBefore: Date
      limit: Int! = 10
      offset: Int! = 0
    ): SearchResults
  }
`;

interface SearchArgs {
  query: string
  types: SearchIndexCollectionName[]
  authorIds?: string[] | null
  tagIds?: string[] | null
  publishedAfter?: Date | null
  publishedBefore?: Date | null
  limit: number
  offset: number
}

// Rank a fixed window before slicing so page size doesn't change fusion.
const depth = 50;

async function keywordResults({query, types}: SearchArgs, filters: SearchFilterParams, context: ResolverContext) {
  const {hits} = await getSearchService().runUnifiedQuery({
    indexName: types.join(",").toLowerCase(),
    params: {query, ...filters, hitsPerPage: depth},
  }, {idsOnly: true});
  return filterNonnull(await Promise.all(hits.map(hit =>
    publicResult({collection: indexToCollectionName(hit._index), id: hit._id}, context, filters)
  )));
}

async function vectorResults({query, types}: SearchArgs, filters: SearchFilterParams, context: ResolverContext) {
  const writing: Array<"posts" | "comments"> = [];
  if (types.includes("Posts")) writing.push("posts");
  if (types.includes("Comments")) writing.push("comments");
  if (!writing.length) throw new Error("Vector search requires Posts or Comments");
  if (process.env.CONTENT_EMBEDDINGS_READY !== "true") throw new Error("Vector search unavailable");
  const {embeddings, model} = await embedSearchQuery(query)
    .catch(cause => { throw new Error("Vector search unavailable", {cause}); });
  const matches = await context.repos.contentEmbeddings.nearest({types: writing, filters}, model, embeddings, depth);
  return filterNonnull(await Promise.all(matches.map(({ref, revision, chunk}) => {
    const [kind, id] = ref.split(":");
    return publicResult({collection: kind === "post" ? "Posts" : "Comments", id, revision, chunk}, context, filters);
  })));
}

function combineRanks(lists: PublicResult[][]) {
  const ranked = new Map<string, PublicResult & {score: number}>();
  for (const list of lists) {
    for (const [index, hit] of list.entries()) {
      const previous = ranked.get(hit.key);
      const score = (previous?.score ?? 0) + (1 / (60 + index + 1));
      ranked.set(hit.key, {...hit, score});
    }
  }
  return [...ranked.values()].sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
}

async function snippet(hit: PublicResult, query: string, context: ResolverContext) {
  const html = await publicHtml(hit, context);
  if (!html) return null;
  if (hit.chunk !== undefined) return embeddingChunks(html)[hit.chunk]?.slice(0, 300);
  const text = htmlToTextDefault(html);
  const lower = text.toLowerCase();
  for (const term of [query.toLowerCase(), ...contentTokens(query)]) {
    const match = lower.indexOf(term);
    if (match < 0) continue;
    const start = Math.max(0, match - 100);
    return text.slice(start, start + 300);
  }
  return null;
}

async function page(results: Promise<PublicResult[]>, {offset, limit, query}: SearchArgs, context: ResolverContext) {
  return (await results).slice(offset, offset + limit).map((hit, index) => ({
    ...hit, rank: offset + index + 1, snippet: once(() => snippet(hit, query, context)),
  }));
}

export const searchQueries = {
  async search(_: void, args: SearchArgs, context: ResolverContext) {
    const {query, types, authorIds, tagIds, publishedAfter, publishedBefore, limit, offset} = args;
    if (!query.trim() || query.length > 1000) throw new Error("Expected 1–1000 characters of search text");
    if (limit < 1 || limit > 20 || offset < 0 || offset + limit > depth) throw new Error("Request 1–20 of the first 50 results");
    if (!types.length || types.length !== new Set(types).size) throw new Error("Expected distinct search types");
    const filters = searchFilterParamsSchema.parse({
      authorIds: authorIds?.length ? authorIds : undefined,
      tagIds: tagIds?.length ? tagIds : undefined,
      publishedAfter: publishedAfter?.getTime(),
      publishedBefore: publishedBefore?.getTime(),
      af: context.forumType === "AlignmentForum" ? true : undefined,
    });

    if (filters.authorIds?.length) {
      filters.authorIds = await visibleAuthorIds(filters.authorIds, context);
      if (!filters.authorIds.length) return {keyword: [], vector: [], combined: []};
    }

    // GraphQL invokes only selected fields. Share promises across siblings and aliases.
    const keyword = once(() => keywordResults(args, filters, context));
    const vector = once(() => vectorResults(args, filters, context));
    return {
      keyword: once(() => page(keyword(), args, context)),
      vector: once(() => page(vector(), args, context)),
      combined: once(() => page(Promise.all([keyword(), vector()]).then(combineRanks), args, context)),
    };
  },
};
