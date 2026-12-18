import gql from "graphql-tag";
import { commentIsNotPublicForAnyReason } from "@/lib/collections/comments/helpers";
import { collectionNameToTypeName } from "@/lib/generated/collectionTypeNames";
import type { QuerysearchArgs as SearchArgs } from "@/lib/generated/gql-codegen/graphql";
import { maxSearchResults, unifiedQuerySchema } from "@/lib/search/NativeSearchClient";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { indexToCollectionName } from "@/server/search/elastic/ElasticConfig";
import { getSearchService } from "@/server/search/searchRequest";

export const searchTypeDefs = gql`
  enum SearchType { Posts Comments Tags Users Sequences }
  enum SearchTagMatch { any all }
  enum SearchEvents { include exclude only }

  union SearchResult = Post | Comment | Tag | User | Sequence

  type SearchPage {
    results: [SearchResult!]!
    """Pass this as page with the same limit until nextPage is null. A page can be empty if all its hits were removed or are inaccessible."""
    nextPage: Int
  }

  extend type Query {
    """Keyword search in relevance order. Pages are zero-based, within the first 10,000 indexed hits."""
    search(
      query: String!
      types: [SearchType!]! = [Posts, Comments, Tags, Users, Sequences]
      """Restrict to these document IDs (up to 1,000)."""
      ids: [String!]
      """Up to 50 author IDs. Matches their profiles, posts (including coauthored posts), comments and sequences they created or contributed to."""
      authorIds: [String!]
      """Match up to 50 tags. Comments use the parent post's tags or the wiki page being discussed."""
      tagIds: [String!]
      tagMatch: SearchTagMatch! = any
      events: SearchEvents! = include
      """Filter postedAt for posts and comments, createdAt otherwise. Start inclusive, end exclusive."""
      date: DateRangeInput
      """Number of indexed hits per page, from 1 to 100."""
      limit: Int! = 10
      page: Int! = 0
    ): SearchPage
  }
`;

function userIsSearchable(user: DbUser | null): user is DbUser {
  return !!user && !user.deleted && !user.deleteContent;
}

async function authorContentIsDeleted(userId: string, context: ResolverContext): Promise<boolean> {
  const author = await context.loaders.Users.load(userId);
  return !!author?.deleteContent;
}

function matchesAuthorFilter(document: DbPost | DbComment, authorIds?: string[]): boolean {
  if (!authorIds) return true;
  if (document.hideAuthor) return false;
  if (authorIds.includes(document.userId)) return true;
  return "coauthorUserIds" in document && document.coauthorUserIds.some(id => authorIds.includes(id));
}

async function postIsSearchable(post: DbPost | null, context: ResolverContext): Promise<boolean> {
  if (!post || post.unlisted || post.deletedDraft || post.hiddenRelatedQuestion || post.onlyVisibleToEstablishedAccounts) return false;
  if (context.forumType === "AlignmentForum" && !post.af) return false;
  if (!await postIsPubliclyVisible(post, context)) return false;
  return !await authorContentIsDeleted(post.userId, context);
}

function tagIsSearchable(tag: DbTag | null): boolean {
  return !!tag && !tag.deleted && !tag.adminOnly && !tag.isPlaceholderPage;
}

async function commentIsSearchable(comment: DbComment, context: ResolverContext): Promise<boolean> {
  const { loaders, forumType } = context;
  if (commentIsNotPublicForAnyReason(comment, forumType)) return false;
  if (comment.authorIsUnreviewed || comment.debateResponse || comment.deletedPublic || comment.spam || comment.retracted) return false;
  if (forumType === "AlignmentForum" && !comment.af) return false;
  if (!comment.postId && !comment.tagId) return false;
  if (comment.postId) {
    const post = await loaders.Posts.load(comment.postId);
    if (!await postIsSearchable(post, context)) return false;
  }
  if (comment.tagId && !tagIsSearchable(await loaders.Tags.load(comment.tagId))) return false;
  return !await authorContentIsDeleted(comment.userId, context);
}

async function loadSearchDocument(
  collectionName: SearchIndexCollectionName,
  id: string,
  authorIds: string[] | undefined,
  context: ResolverContext,
) {
  const { loaders, forumType } = context;
  const isAF = forumType === "AlignmentForum";
  switch (collectionName) {
    case "Posts": {
      const post = await loaders.Posts.load(id);
      if (!post || post.shortform || post.baseScore < 0) return null;
      if (!matchesAuthorFilter(post, authorIds)) return null;
      return await postIsSearchable(post, context) ? post : null;
    }
    case "Comments": {
      const comment = await loaders.Comments.load(id);
      if (!comment || !matchesAuthorFilter(comment, authorIds)) return null;
      return await commentIsSearchable(comment, context) ? comment : null;
    }
    case "Tags": {
      const tag = await loaders.Tags.load(id);
      return tagIsSearchable(tag) ? tag : null;
    }
    case "Users": {
      const user = await loaders.Users.load(id);
      if (!userIsSearchable(user) || (isAF && !user.groups?.includes("alignmentForum"))) return null;
      return user;
    }
    case "Sequences": {
      const sequence = await loaders.Sequences.load(id);
      if (!sequence || sequence.hidden || sequence.draft || sequence.isDeleted || (isAF && !sequence.af)) return null;
      return sequence;
    }
  }
}

async function resolveSearchHit(hit: SearchDocument, authorIds: string[] | undefined, context: ResolverContext) {
  const collectionName = indexToCollectionName(hit._index);
  const document = await loadSearchDocument(collectionName, hit._id, authorIds, context);
  const filtered = await accessFilterSingle(context.currentUser, collectionName, document, context);
  return filtered && { ...filtered, __typename: collectionNameToTypeName[collectionName] };
}

async function filterSequencesByAuthor(hits: SearchDocument[], authorIds: string[], context: ResolverContext) {
  const sequenceIds = hits.filter(hit => hit._index === "sequences").map(hit => hit._id);
  if (!sequenceIds.length) return hits;
  const matches = await context.repos.sequences.getSearchIdsByAuthor(sequenceIds, authorIds);
  return hits.filter(hit => hit._index !== "sequences" || matches.has(hit._id));
}

export const searchQueries = {
  async search(_root: void, args: SearchArgs, context: ResolverContext) {
    const { query, types, ids, authorIds, tagIds, tagMatch, events, date, limit, page } = args;
    if (!query.trim()) throw new Error("Expected non-empty search text");
    if (limit < 1 || limit > 100) throw new Error("Expected a search limit from 1 to 100");
    if (types.length !== new Set(types).size) throw new Error("Expected distinct search types");
    if (date?.gte && date.lt && date.gte >= date.lt) throw new Error("Expected date.gte before date.lt");

    const { indexName, params } = unifiedQuerySchema.parse({
      indexName: types.join(",").toLowerCase(),
      params: {
        query,
        page,
        hitsPerPage: limit,
        ids: ids ?? undefined,
        authorIds: authorIds ?? undefined,
        tagIds: tagIds ?? undefined,
        tagMatch,
        events: events === "include" ? undefined : events,
        publishedAfter: date?.gte?.getTime(),
        publishedBefore: date?.lt ? date.lt.getTime() - 1 : undefined,
        af: context.forumType === "AlignmentForum" ? true : undefined,
      },
    });

    const authors = authorIds && await Promise.all(authorIds.map(id => context.loaders.Users.load(id)));
    const currentAuthorIds = authors?.filter(userIsSearchable).map(user => user._id);
    if (!types.length || ids?.length === 0 || currentAuthorIds?.length === 0 || tagIds?.length === 0) {
      return { results: [], nextPage: null };
    }

    const { hits, nbPages } = await getSearchService().runUnifiedQuery({
      indexName,
      params: { ...params, authorIds: currentAuthorIds },
    }, { idsOnly: true });
    const matches = currentAuthorIds ? await filterSequencesByAuthor(hits, currentAuthorIds, context) : hits;
    const results = await Promise.all(matches.map(hit => resolveSearchHit(hit, currentAuthorIds, context)));
    const nextPage = page + 1;
    const hasMore = nextPage < nbPages && nextPage * limit < maxSearchResults;
    return { results: filterNonnull(results), nextPage: hasMore ? nextPage : null };
  },
};
