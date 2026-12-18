import gql from "graphql-tag";
import once from "lodash/once";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { searchFilterParamsSchema, type SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { embeddingChunks, embedSearchQuery } from "@/server/contentEmbeddings";
import { indexToCollectionName } from "@/server/search/elastic/ElasticConfig";
import { contentTokens } from "@/server/search/elastic/parseQuery";
import { getSearchService } from "@/server/search/searchRequest";
import { publicHtml, publicResults, type PublicResult } from "@/server/search/publicSearchResults";

export const searchTypeDefs = gql`
  enum SearchType { Posts Comments Tags Users Sequences }

  type SearchContents { markdown: String }
  type UserSearchResult { _id: String!, displayName: String, slug: String, pageUrl: String }
  type TagSearchResult { _id: String!, name: String!, slug: String! }
  type SequenceSearchResult { _id: String!, title: String! }

  type PostSearchResult {
    _id: String!
    title: String!
    slug: String!
    pageUrl: String!
    postedAt: Date!
    baseScore: Float
    commentCount: Float
    userId: String
    author: String
    user: UserSearchResult
    coauthorUserIds: [String!]!
    coauthors: [UserSearchResult!]!
    contents: SearchContents
  }

  type CommentSearchResult {
    _id: String!
    postId: String
    tagId: String
    pageUrl: String
    postedAt: Date!
    baseScore: Float
    userId: String
    author: String
    user: UserSearchResult
    contents: SearchContents
  }

  """Exactly one document field is populated. Rank starts at one within each list."""
  type SearchHit {
    rank: Int!
    snippet: String
    post: PostSearchResult
    comment: CommentSearchResult
    user: UserSearchResult
    tag: TagSearchResult
    sequence: SequenceSearchResult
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

const depth = 50;

async function keywordResults({query, types}: SearchArgs, filters: SearchFilterParams, context: ResolverContext) {
  const {hits} = await getSearchService().runUnifiedQuery({
    indexName: types.join(",").toLowerCase(),
    params: {query, ...filters, hitsPerPage: depth},
  }, {idsOnly: true});
  return publicResults(hits.map(hit => ({
    collection: indexToCollectionName(hit._index), id: hit._id,
  })), filters, context);
}

async function vectorResults({query, types}: SearchArgs, filters: SearchFilterParams, context: ResolverContext) {
  const documentTypes: Array<"posts" | "comments"> = [];
  if (types.includes("Posts")) documentTypes.push("posts");
  if (types.includes("Comments")) documentTypes.push("comments");
  if (!documentTypes.length) throw new Error("Vector search requires Posts or Comments");
  if (process.env.CONTENT_EMBEDDINGS_READY !== "true") throw new Error("Vector search unavailable");
  const {embeddings, model} = await embedSearchQuery(query)
    .catch(cause => { throw new Error("Vector search unavailable", {cause}); });
  const matches = await context.repos.contentEmbeddings.nearest({types: documentTypes, filters}, model, embeddings, depth);
  return publicResults(matches.map(({documentRef, revisionId, chunk}) => {
    const [kind, id] = documentRef.split(":");
    if (kind !== "post" && kind !== "comment") throw new Error("Invalid search document reference");
    return {collection: kind === "post" ? "Posts" : "Comments", id, revisionId, chunk};
  }), filters, context);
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

function rankedHit({offset, query}: SearchArgs, context: ResolverContext, hit: PublicResult, index: number) {
  return {...hit, rank: offset + index + 1, snippet: once(snippet.bind(null, hit, query, context))};
}

async function page(
  args: SearchArgs, context: ResolverContext, rankings: Array<() => Promise<PublicResult[]>>,
) {
  const lists = await Promise.all(rankings.map(getResults => getResults()));
  const results = lists.length === 1 ? lists[0] : combineRanks(lists);
  return results.slice(args.offset, args.offset + args.limit).map(rankedHit.bind(null, args, context));
}

export const searchQueries = {
  search(_: void, args: SearchArgs, context: ResolverContext) {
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

    const keyword = once(keywordResults.bind(null, args, filters, context));
    const vector = once(vectorResults.bind(null, args, filters, context));
    return {
      keyword: once(page.bind(null, args, context, [keyword])),
      vector: once(page.bind(null, args, context, [vector])),
      combined: once(page.bind(null, args, context, [keyword, vector])),
    };
  },
};
