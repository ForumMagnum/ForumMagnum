import { defaultFieldResolver, type GraphQLFieldResolver, type GraphQLResolveInfo } from "graphql";
import { asyncFilter } from "@/lib/utils/asyncUtils";
import { commentIsNotPublicForAnyReason } from "@/lib/collections/comments/helpers";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { postIsPubliclyVisible } from "@/server/permissions/accessFilters";

interface Candidate {
  collection: SearchIndexCollectionName
  id: string
  revision?: string
  chunk?: number
}

export interface PublicResult {
  key: string
  post?: Partial<DbPost>
  comment?: Partial<DbComment>
  tag?: Partial<DbTag>
  user?: Partial<DbUser>
  sequence?: Partial<DbSequence>
  chunk?: number
}

async function publicUser(id: string, context: ResolverContext) {
  const user = await context.loaders.Users.load(id);
  return user && !user.deleteContent && await accessFilterSingle(null, "Users", user, context);
}

async function visibleAccount(id: string, context: ResolverContext) {
  const user = await context.loaders.Users.load(id);
  return !!user && !user.deleted && !user.deleteContent;
}

export function visibleAuthorIds(ids: string[], context: ResolverContext) {
  return asyncFilter(ids, id => visibleAccount(id, context));
}

async function authorVisible(doc: DbPost | DbComment | DbRevision, context: ResolverContext) {
  if (!doc.userId || !await visibleAccount(doc.userId, context)) return false;
  if ("hideAuthor" in doc) return !doc.hideAuthor;
  if (!doc.collectionName) return false;
  if (doc.collectionName !== "Posts" && doc.collectionName !== "Comments") return true;
  if (!doc.documentId) return false;
  const source = await context.loaders[doc.collectionName].load(doc.documentId);
  return !!source && !source.hideAuthor;
}

function isSearchResult({path}: GraphQLResolveInfo) {
  for (let parent = path.prev; parent; parent = parent.prev) {
    if (parent.typename === "SearchHit") return true;
  }
  return false;
}

// Linked posts, parents and revisions are loaded afresh by their ordinary
// resolvers. Protect attribution at the field, including aliases at any depth.
// Leave other queries in the same operation and shared DataLoader rows alone.
export function withSearchAuthorFields<T extends DbPost | DbComment | DbRevision>(
  type: "Post" | "Comment" | "Revision",
  resolvers: Record<string, Record<string, GraphQLFieldResolver<T, ResolverContext>>>,
) {
  const fields = {...resolvers[type]};
  const names = ["userId", "user"];
  if (type !== "Revision") names.push("author");
  if (type === "Post") names.push("coauthorUserIds", "coauthors", "coauthorStatuses");
  for (const name of names) {
    const resolve = fields[name] ?? defaultFieldResolver;
    const resolveSearch: GraphQLFieldResolver<T, ResolverContext> = async (doc, args, context, info) => {
      if (name.startsWith("coauthor") && "coauthorUserIds" in doc) {
        const ids = doc.hideAuthor ? [] : await visibleAuthorIds(doc.coauthorUserIds, context);
        return resolve({
          ...doc, coauthorUserIds: ids,
          coauthorStatuses: doc.coauthorStatuses?.filter(status => ids.includes(status.userId)),
        }, args, context, info);
      }
      if (await authorVisible(doc, context)) return resolve(doc, args, context, info);
      // Comment.userId is String! and an empty string cannot identify a user.
      return type === "Comment" && name === "userId" ? "" : null;
    };
    fields[name] = (doc, args, context, info) =>
      (isSearchResult(info) ? resolveSearch : resolve)(doc, args, context, info);
  }
  return {[type]: fields};
}

async function contentRemoved(doc: DbPost | DbComment, context: ResolverContext) {
  return (await context.loaders.Users.load(doc.userId))?.deleteContent;
}

async function publicTag(id: string, context: ResolverContext) {
  const tag = await context.loaders.Tags.load(id);
  return tag && !tag.adminOnly && !tag.isPlaceholderPage && await accessFilterSingle(null, "Tags", tag, context);
}

async function publicPost(id: string, context: ResolverContext) {
  const post = await context.loaders.Posts.load(id);
  if (!post || post.deletedDraft || post.unlisted || post.hiddenRelatedQuestion ||
      post.onlyVisibleToEstablishedAccounts || !post.postedAt || post.postedAt > new Date() ||
      (context.forumType === "AlignmentForum" && !post.af) || !await postIsPubliclyVisible(post, context)) return null;
  return await contentRemoved(post, context) ? null : post;
}

function matchesWriting(doc: DbPost | DbComment, post: DbPost | null, revision: string | undefined, filters: SearchFilterParams) {
  const {authorIds, tagIds, publishedAfter, publishedBefore} = filters;
  const date = doc.postedAt.getTime();
  if (revision !== undefined && revision !== doc.contents_latest) return false;
  if (publishedAfter !== undefined && date < publishedAfter) return false;
  if (publishedBefore !== undefined && date > publishedBefore) return false;
  if (authorIds?.length) {
    if (doc.hideAuthor || !authorIds.some(id => doc.userId === id || ("coauthorUserIds" in doc && doc.coauthorUserIds.includes(id)))) return false;
  }
  if (tagIds?.length && !tagIds.some(id => "tagId" in doc && doc.tagId ? doc.tagId === id : post?.tagRelevance?.[id] > 0)) return false;
  return true;
}

function visibleComment(doc: DbComment, context: ResolverContext) {
  return !doc.deletedPublic && !doc.spam && !doc.retracted && !doc.debateResponse &&
    !doc.authorIsUnreviewed && !!doc.postedAt && doc.postedAt <= new Date() &&
    (context.forumType !== "AlignmentForum" || doc.af) && !commentIsNotPublicForAnyReason(doc, context.forumType);
}

// The normal ID resolvers can follow a link to a pending comment. Keep only
// public references in the already checked discussion, including the raw IDs.
async function publicReference(id: string | null | undefined, source: DbComment, context: ResolverContext) {
  if (!id) return null;
  const target = await context.loaders.Comments.load(id);
  return target && target.postId === source.postId && target.tagId === source.tagId &&
    visibleComment(target, context) && !await contentRemoved(target, context) ? id : null;
}

export async function publicResult(candidate: Candidate, context: ResolverContext, filters: SearchFilterParams): Promise<PublicResult | null> {
  const {collection, id, revision, chunk} = candidate;
  const key = `${collection}:${id}`;
  switch (collection) {
    case "Posts": {
      const doc = await publicPost(id, context);
      if (!doc || doc.shortform || doc.baseScore < 0 || !matchesWriting(doc, doc, revision, filters)) return null;
      const post = await accessFilterSingle(null, "Posts", doc, context);
      return post && {key, post, chunk};
    }
    case "Comments": {
      const doc = await context.loaders.Comments.load(id);
      if (!doc || !visibleComment(doc, context) || (!doc.postId && !doc.tagId)) return null;
      const post = doc.postId ? await publicPost(doc.postId, context) : null;
      if ((doc.postId && !post) || (doc.tagId && !await publicTag(doc.tagId, context)) ||
          !matchesWriting(doc, post, revision, filters) || await contentRemoved(doc, context)) return null;
      const comment = await accessFilterSingle(null, "Comments", doc, context);
      if (!comment) return null;
      const [parentCommentId, topLevelCommentId, parentAnswerId] = await Promise.all(
        [comment.parentCommentId, comment.topLevelCommentId, comment.parentAnswerId].map(ref => publicReference(ref, doc, context))
      );
      return {key, comment: {...comment, parentCommentId, topLevelCommentId, parentAnswerId}, chunk};
    }
    case "Tags": {
      const tag = await publicTag(id, context);
      return tag ? {key, tag} : null;
    }
    case "Users": {
      const user = await publicUser(id, context);
      return user && !user.hideFromPeopleDirectory && (!filters.af || user.groups?.includes("alignmentForum")) ? {key, user} : null;
    }
    case "Sequences": {
      const doc = await context.loaders.Sequences.load(id);
      if (!doc || doc.hidden || (filters.af && !doc.af)) return null;
      const sequence = await accessFilterSingle(null, "Sequences", doc, context);
      return sequence && {key, sequence};
    }
  }
}

// Never return text stored in the search index. Comments store their
// published HTML inline, whereas posts point to a normalized revision.
export async function publicHtml({post, comment, tag, sequence}: PublicResult, context: ResolverContext) {
  if (!post) return comment?.contents?.html ?? tag?.description?.html ?? sequence?.contents?.html;
  if (!post.contents_latest) return null;
  const rev = await context.loaders.Revisions.load(post.contents_latest);
  if (!rev || rev.draft || rev.collectionName !== "Posts" || rev.documentId !== post._id || rev.fieldName !== "contents") return null;
  return (await accessFilterSingle(null, "Revisions", rev, context))?.html;
}
