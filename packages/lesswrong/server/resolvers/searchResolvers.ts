import gql from "graphql-tag";
import { commentIsNotPublicForAnyReason } from "@/lib/collections/comments/helpers";
import { collectionNameToTypeName } from "@/lib/generated/collectionTypeNames";
import type { QuerysearchArgs } from "@/lib/generated/gql-codegen/graphql";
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
  input SearchDateRangeInput { gte: Date, lt: Date }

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
      date: SearchDateRangeInput
      """Number of indexed hits per page, from 1 to 100."""
      limit: Int! = 10
      page: Int! = 0
    ): SearchPage
  }
`;

async function postIsSearchable(post: DbPost | null, context: ResolverContext): Promise<boolean> {
  if (!post || post.unlisted || post.deletedDraft || post.hiddenRelatedQuestion || post.onlyVisibleToEstablishedAccounts) return false;
  if (context.forumType === "AlignmentForum" && !post.af) return false;
  if (!await postIsPubliclyVisible(post, context)) return false;
  const author = await context.loaders.Users.load(post.userId);
  return !author?.deleteContent;
}

function tagIsSearchable(tag: DbTag | null): boolean {
  return !!tag && !tag.deleted && !tag.adminOnly && !tag.isPlaceholderPage;
}

async function loadSearchDocument(collectionName: SearchIndexCollectionName, id: string, authorIds: string[] | undefined, context: ResolverContext) {
  const { loaders, forumType } = context;
  const isAF = forumType === "AlignmentForum";
  switch (collectionName) {
    case "Posts": {
      const post = await loaders.Posts.load(id);
      if (!post || post.shortform || post.baseScore < 0) return null;
      if (authorIds && (post.hideAuthor || !authorIds.some(id => id === post.userId || post.coauthorUserIds.includes(id)))) return null;
      return await postIsSearchable(post, context) ? post : null;
    }
    case "Comments": {
      const comment = await loaders.Comments.load(id);
      if (!comment || commentIsNotPublicForAnyReason(comment, forumType)) return null;
      if (comment.authorIsUnreviewed || comment.debateResponse || comment.deletedPublic || comment.spam || comment.retracted) return null;
      if (authorIds && (comment.hideAuthor || !authorIds.includes(comment.userId))) return null;
      if ((isAF && !comment.af) || (!comment.postId && !comment.tagId)) return null;
      if (comment.postId) {
        const post = await loaders.Posts.load(comment.postId);
        if (!await postIsSearchable(post, context)) return null;
      }
      if (comment.tagId && !tagIsSearchable(await loaders.Tags.load(comment.tagId))) return null;
      const author = await loaders.Users.load(comment.userId);
      return author?.deleteContent ? null : comment;
    }
    case "Tags": {
      const tag = await loaders.Tags.load(id);
      return tagIsSearchable(tag) ? tag : null;
    }
    case "Users": {
      const user = await loaders.Users.load(id);
      if (!user || user.deleted || user.deleteContent || (isAF && !user.groups?.includes("alignmentForum"))) return null;
      return user;
    }
    case "Sequences": {
      const sequence = await loaders.Sequences.load(id);
      if (!sequence || sequence.hidden || sequence.draft || sequence.isDeleted || (isAF && !sequence.af)) return null;
      return sequence;
    }
  }
}

async function getSearchResult(hit: SearchDocument, authorIds: string[] | undefined, context: ResolverContext) {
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
  async search(_root: void, args: QuerysearchArgs, context: ResolverContext) {
    const { query, types, ids, authorIds, tagIds, tagMatch, events, date, limit, page } = args;
    if (!query.trim()) throw new Error("Expected non-empty search text");
    if (limit < 1 || limit > 100) throw new Error("Expected a search limit from 1 to 100");
    if (types.length !== new Set(types).size) throw new Error("Expected distinct search types");
    if (date?.gte && date.lt && date.gte >= date.lt) throw new Error("Expected date.gte before date.lt");

    const request = unifiedQuerySchema.parse({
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
    if (authorIds) {
      const authors = await Promise.all(authorIds.map(id => context.loaders.Users.load(id)));
      request.params.authorIds = authors.flatMap(user => user && !user.deleted && !user.deleteContent ? [user._id] : []);
    }
    const currentAuthorIds = request.params.authorIds;
    if (!types.length || ids?.length === 0 || currentAuthorIds?.length === 0 || tagIds?.length === 0) {
      return { results: [], nextPage: null };
    }

    const { hits, nbPages } = await getSearchService().runUnifiedQuery(request, { idsOnly: true });
    const matches = currentAuthorIds ? await filterSequencesByAuthor(hits, currentAuthorIds, context) : hits;
    const results = await Promise.all(matches.map(hit => getSearchResult(hit, currentAuthorIds, context)));
    const nextPage = page + 1;
    const hasMore = nextPage < nbPages && nextPage * limit < maxSearchResults;
    return { results: filterNonnull(results), nextPage: hasMore ? nextPage : null };
  },
};
