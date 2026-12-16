import DataLoader from "dataloader";
import pick from "lodash/pick";
import omit from "lodash/omit";
import { hideUnreviewedAuthorCommentsSettings, type ForumTypeString } from "@/lib/instanceSettings";
import { commentGetAbsolutePageUrlFromIds, commentIsNotPublicForAnyReason } from "@/lib/collections/comments/helpers";
import { customBaseScoreReadAccess } from "@/lib/collections/comments/voting";
import { postGetAbsolutePageUrl } from "@/lib/collections/posts/helpers";
import { userGetDisplayName } from "@/lib/collections/users/helpers";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { getPublicByline, getShownAuthor } from "@/server/permissions/publicAuthors";

export interface PublicDocument {
  ref: string
  title: string
  url: string
  revision: string | null
  postedAt: Date
  af: boolean
  karma: number | null
  byline: string | null
  authorRefs: string[]
  postRef?: string
  tagRef?: string
  parentRef?: string | null
  threadRef?: string | null
}

export const commentFields = {
  _id: 1, postId: 1, tagId: 1, parentCommentId: 1, topLevelCommentId: 1, tagCommentType: 1, userId: 1,
  af: 1, postedAt: 1, contents_latest: 1, baseScore: 1, afBaseScore: 1, hideKarma: 1, hideAuthor: 1,
  retracted: 1, deletedPublic: 1, spam: 1, authorIsUnreviewed: 1, draft: 1, rejected: 1, deleted: 1,
} as const;

export type CommentMetadata = Pick<DbComment, keyof typeof commentFields>;

export interface ReadingContext {
  db: ResolverContext
  comments: DataLoader<string, CommentMetadata | null>
  lengths: DataLoader<string, number | null>
}

async function loadCommentMetadata(db: ResolverContext, ids: readonly string[]) {
  const rows = await db.Comments.find({_id: {$in: [...ids]}}, {}, commentFields).fetch();
  const byId = new Map(rows.map(row => [row._id, row]));
  return ids.map(id => byId.get(id) ?? null);
}

async function loadLengths(db: ResolverContext, ids: readonly string[]) {
  const rows = await db.Revisions.find({_id: {$in: [...ids]}}, {}, {wordCount: 1}).fetch();
  const byId = new Map(rows.map(row => [row._id, row.wordCount]));
  return ids.map(id => byId.get(id) ?? null);
}

export function createReadingContext(forumType: ForumTypeString): ReadingContext {
  const db = createAnonymousContext({forumType});
  return {
    db,
    comments: new DataLoader(ids => loadCommentMetadata(db, ids)),
    lengths: new DataLoader(ids => loadLengths(db, ids)),
  };
}

export async function publicPost(id: string, db: ResolverContext) {
  const post = await db.loaders.Posts.load(id);
  if (!post || post.unlisted || post.onlyVisibleToEstablishedAccounts || post.hiddenRelatedQuestion || !post.postedAt ||
      post.postedAt > new Date() || !(await postIsPubliclyVisible(post, db))) return null;
  return post;
}

export async function publicTag(id: string, db: ResolverContext) {
  const tag = await db.loaders.Tags.load(id);
  if (!tag || tag.adminOnly || tag.isPlaceholderPage || !await accessFilterSingle(null, "Tags", tag, db)) return null;
  return tag;
}

export function researchReviewCutoff(db: ResolverContext) {
  const date = hideUnreviewedAuthorCommentsSettings.get(db.forumType);
  return date && Number.isFinite(Date.parse(date)) ? date : null;
}

export function commentIsPublished(comment: CommentMetadata, db: ResolverContext) {
  return !comment.deletedPublic && !comment.spam && !!comment.postedAt &&
    comment.postedAt <= new Date() && (!comment.authorIsUnreviewed || !!researchReviewCutoff(db)) &&
    !commentIsNotPublicForAnyReason(comment, db.forumType);
}

export function commentIsReadable(comment: CommentMetadata, db: ResolverContext) {
  return !comment.retracted && commentIsPublished(comment, db);
}

export async function publicComment(id: string, context: ReadingContext) {
  const {db} = context;
  const comment = await context.comments.load(id);
  if (!comment || !commentIsReadable(comment, db)) return null;
  const post = comment.postId ? await publicPost(comment.postId, db) : null;
  const tag = comment.tagId ? await publicTag(comment.tagId, db) : null;
  if ((!post && !tag) || (comment.postId && !post) || (comment.tagId && !tag)) return null;
  return {comment, post, tag};
}

function credits(users: Array<DbUser | null>, forumType: ForumTypeString) {
  const authors = users.filter(user => user !== null);
  return {
    byline: authors.map(user => userGetDisplayName(user, forumType)).join(", ") || null,
    authorRefs: authors.map(user => `user:${user._id}`),
  };
}

export function visibleScore(fields: {baseScore?: number | null, afBaseScore?: number | null}, forumType: ForumTypeString) {
  return (forumType === "AlignmentForum" ? fields.afBaseScore : fields.baseScore) ?? null;
}

export function visibleCommentScore(comment: CommentMetadata, db: ResolverContext, viewer: DbUser | null = null) {
  return customBaseScoreReadAccess(viewer, comment) ? visibleScore(comment, db.forumType) : null;
}

export async function readPost(id: string, {db}: ReadingContext): Promise<PublicDocument | null> {
  const post = await publicPost(id, db);
  if (!post) return null;
  const permitted = await accessFilterSingle(null, "Posts", post, db);
  if (!permitted) return null;
  return {
    ref: `post:${id}`,
    url: postGetAbsolutePageUrl(post, db.forumType),
    title: post.title,
    revision: post.contents_latest,
    postedAt: post.postedAt,
    af: post.af,
    karma: visibleScore(permitted, db.forumType),
    ...credits(await getPublicByline(post, db), db.forumType),
  };
}

async function relatedRef(id: string | null, comment: CommentMetadata, context: ReadingContext) {
  if (!id) return null;
  const related = await publicComment(id, context);
  if (!related || related.comment.postId !== comment.postId || related.comment.tagId !== comment.tagId) return null;
  return `comment:${id}`;
}

export async function readComment(id: string, context: ReadingContext): Promise<PublicDocument | null> {
  const {db} = context;
  const source = await publicComment(id, context);
  if (!source) return null;
  const {comment, post, tag} = source;
  const [author, parentRef, threadRef] = await Promise.all([
    getShownAuthor(comment, db),
    relatedRef(comment.parentCommentId, comment, context),
    relatedRef(comment.topLevelCommentId ?? id, comment, context),
  ]);
  return {
    ref: `comment:${id}`,
    url: commentGetAbsolutePageUrlFromIds({
      postId: post?._id, postSlug: post?.slug, tagSlug: tag?.slug, tagCommentType: comment.tagCommentType, commentId: id,
    }, db.forumType),
    title: post?.title ?? tag?.name ?? "",
    postRef: post ? `post:${post._id}` : undefined,
    tagRef: tag ? `tag:${tag._id}` : undefined,
    parentRef: comment.parentCommentId && !parentRef ? "unavailable" : parentRef,
    threadRef,
    revision: comment.contents_latest,
    postedAt: comment.postedAt,
    af: comment.af,
    karma: visibleCommentScore(comment, db),
    ...credits([author], db.forumType),
  };
}

export async function projectDocument(doc: PublicDocument, fields: string[] | undefined, context: ReadingContext) {
  const projected: Partial<PublicDocument> = fields ? pick(doc, fields) : omit(doc, "authorRefs");
  const includeLength = !fields || fields.includes("wordCount");
  const wordCount = includeLength && doc.revision ? await context.lengths.load(doc.revision) : null;
  return {...projected, ref: doc.ref, wordCount: includeLength ? wordCount : undefined};
}
