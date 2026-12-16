import chunk from "lodash/chunk";
import orderBy from "lodash/orderBy";
import { getVotingSystemNameForDocument } from "@/lib/collections/comments/helpers";
import { CommentsViews } from "@/lib/collections/comments/views";
import { getPlaintextMainText } from "@/lib/collections/revisions/mainTextFilter";
import { getDenormalizedEditableResolver } from "@/lib/editor/make_editable";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { replaceSpecialFieldSelectors, viewTermsToQuery } from "@/lib/utils/viewUtils";
import type { NamesAttachedReactionsScore } from "@/lib/voting/namesAttachedReactions";
import { userIsAdminOrMod, userOwns } from "@/lib/vulcan-users/permissions";
import { getAgentMarkdown, getRevisionMarkdown } from "@/server/editor/revisionMarkdown";
import type { MarkdownPurpose } from "@/server/markdownApi/apiUtil";
import { getShownAuthor } from "@/server/permissions/publicAuthors";
import { commentFields, commentIsPublished, publicTag, visibleCommentScore, type CommentMetadata } from "./documents";
import { viewerAuthor, viewerPostHeader } from "./viewerPosts";

export interface ViewerComment {
  _id: string
  parentCommentId: string | null
  postedAt: Date
  draft: boolean
  retracted: boolean
  user: {slug: string, displayName: string} | null
  karma: number | null
  voteCount: number | null
  votingSystem: string
  extendedScore: NamesAttachedReactionsScore | null
  body: string | null
}

const commentContents = getDenormalizedEditableResolver("Comments", "contents");

async function commentBody(comment: DbComment, purpose: MarkdownPurpose, db: ResolverContext) {
  const revision = await commentContents(comment, {}, db);
  if (!revision) return null;
  const convert = purpose === "agent" ? getAgentMarkdown : getRevisionMarkdown;
  const text = (await convert(revision, db))?.trim();
  if (text) return text;
  const plain = revision.html && getPlaintextMainText(revision.html).trim();
  if (!plain) return null;
  return plain.length > 600 ? plain.slice(0, 600).trimEnd() + "..." : plain;
}

function visibleToViewer(comment: CommentMetadata, db: ResolverContext) {
  if (db.forumType === "AlignmentForum" && !comment.af) return false;
  return commentIsPublished(comment, db) || userOwns(db.currentUser, comment) || userIsAdminOrMod(db.currentUser);
}

async function viewerParentId(comment: DbComment, db: ResolverContext) {
  if (!comment.parentCommentId || comment.parentCommentId === comment._id) return null;
  const parent = await db.loaders.Comments.load(comment.parentCommentId);
  if (!parent || parent.postId !== comment.postId || parent.tagId !== comment.tagId || !visibleToViewer(parent, db)) return null;
  return await accessFilterSingle(db.currentUser, "Comments", parent, db) ? parent._id : null;
}

async function projectComment(comment: DbComment, purpose: MarkdownPurpose | null, db: ResolverContext): Promise<ViewerComment | null> {
  if (!visibleToViewer(comment, db)) return null;
  const permitted = await accessFilterSingle(db.currentUser, "Comments", comment, db);
  if (!permitted) return null;
  const af = db.forumType === "AlignmentForum";
  const karma = visibleCommentScore(comment, db, db.currentUser);
  const voteCount = af ? permitted.afVoteCount : permitted.voteCount;
  const extendedScore = af ? permitted.afExtendedScore : permitted.extendedScore;
  const [user, votingSystem, body, parentCommentId] = await Promise.all([
    getShownAuthor(comment, db),
    getVotingSystemNameForDocument(comment, "Comments", db),
    purpose && permitted.contents ? commentBody(comment, purpose, db) : null,
    viewerParentId(comment, db),
  ]);
  return {
    _id: comment._id,
    parentCommentId,
    postedAt: comment.postedAt,
    draft: comment.draft,
    retracted: comment.retracted,
    user: viewerAuthor(user, db),
    karma,
    voteCount: karma === null ? null : voteCount ?? null,
    votingSystem,
    extendedScore: karma === null ? null : extendedScore ?? null,
    body,
  };
}

export async function viewerComment(idOrSlug: string, commentId: string, purpose: MarkdownPurpose, db: ResolverContext) {
  const [post, raw] = await Promise.all([viewerPostHeader({idOrSlug}, db), db.loaders.Comments.load(commentId)]);
  if (!post || !raw || raw.postId !== post._id) return null;
  const comment = await projectComment(raw, purpose, db);
  return comment ? {post, comment} : null;
}

type DiscussionOptions =
  | {topLevelIndex: true, limit: number}
  | {sort: "top" | "new" | "old", limit: number, purpose: MarkdownPurpose};

export async function viewerPostComments(postId: string, options: DiscussionOptions, db: ResolverContext) {
  const index = "topLevelIndex" in options;
  const sort = index ? "top" : options.sort;
  const {selector} = CommentsViews.getView("postCommentsTop")({view: "postCommentsTop", postId});
  const rows = await db.Comments.find({
    ...replaceSpecialFieldSelectors(selector),
    draft: false,
    debateResponse: {$ne: true},
    ...(index ? {parentCommentId: null} : {}),
  }, {}, {...commentFields, promoted: 1}).fetch();
  const visible = rows.filter(row => visibleToViewer(row, db) && !row.deleted && !row.spam);
  const ranked = sort === "top"
    ? orderBy(visible, [
      row => !!row.promoted,
      row => visibleCommentScore(row, db, db.currentUser) ?? -Infinity,
      "postedAt", "_id",
    ], ["desc", "desc", "desc", "desc"])
    : orderBy(visible, ["postedAt", "_id"], [sort === "new" ? "desc" : "asc", "desc"]);
  const comments: ViewerComment[] = [];
  for (const batch of chunk(ranked.slice(0, options.limit), 50)) {
    const results = await Promise.all(batch.map(async row => {
      const comment = await db.loaders.Comments.load(row._id);
      return comment?.postId === postId ? projectComment(comment, index ? null : options.purpose, db) : null;
    }));
    comments.push(...results.filter(comment => comment !== null));
  }
  return comments;
}

export async function viewerProfileComments(userId: string, db: ResolverContext) {
  const {selector, options} = await viewTermsToQuery(CommentsViews,
    {view: "profileComments", userId, sortBy: "new", drafts: "exclude", limit: 8}, undefined, db);
  const rows = await db.Comments.find(selector, options).fetch();
  const comments = await Promise.all(rows.map(async row => {
    const post = row.postId ? await viewerPostHeader({id: row.postId}, db) : null;
    if (row.postId && (!post || post.draft || post.unlisted)) return null;
    const tag = row.tagId ? await publicTag(row.tagId, db) : null;
    if ((row.tagId && !tag) || (!post && !tag)) return null;
    const comment = await projectComment(row, "agent", db);
    if (!comment?.user) return null;
    return {
      ...comment, post,
      tag: tag && {name: tag.name, slug: tag.slug},
      tagCommentType: row.tagCommentType,
    };
  }));
  return comments.filter(comment => comment !== null);
}
