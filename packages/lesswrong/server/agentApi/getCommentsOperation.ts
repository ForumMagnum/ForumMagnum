import { z } from "zod";
import keyBy from "lodash/keyBy";
import { gql } from "@/lib/generated/gql-codegen";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { postGetAbsolutePageUrl, postGetCommentCount } from "@/lib/collections/posts/helpers";
import { commentGetAbsolutePageUrlFromIds, commentGetKarma } from "@/lib/collections/comments/helpers";
import { CommentsViews } from "@/lib/collections/comments/views";
import { unflattenComments, type CommentTreeNode } from "@/lib/utils/unflatten";
import { mergeWithDefaultViewSelector } from "@/lib/utils/viewUtils";
import { runQuery } from "@/server/vulcan-lib/query";
import { defineAgentApiOperation } from "./operation";
import { notFoundReason, parseItemReference, resolvePostOrComment } from "./itemReferences";
import {
  agreementScore,
  countReactions,
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  minLimit,
  remainingBudget,
  renderExcerpt,
  renderReactions,
  sliceMarkdown,
  type ContentSlice,
  type ReactionCount,
} from "./rendering";

const COMMENT_EXCERPT_CHARS = 500;
const COMMENT_FULL_MAX_CHARS = 20_000;
const MAX_LIMIT = 200;

const AgentApiCommentsContentQuery = gql(`
  query AgentApiCommentsContent($commentIds: [String!], $limit: Int) {
    comments(selector: { default: { commentIds: $commentIds } }, limit: $limit) {
      results {
        _id
        extendedScore
        user { displayName }
        contents { markdown }
      }
    }
  }
`);

const inputSchema = z.object({
  post: z.string().describe("The post, as an ID, slug or LessWrong URL"),
  sort: z.enum(["top", "new", "old"]).default("top")
    .describe("Order of threads and of replies within each thread: top (karma), new or old"),
  limit: z.number().int().min(1).max(MAX_LIMIT).default(50).describe("Comments per page"),
  offset: z.number().int().min(0).default(0).describe("Number of comments to skip, in thread order"),
  content: z.enum(["excerpt", "full"]).default("excerpt")
    .describe(`excerpt: the first ~${COMMENT_EXCERPT_CHARS} characters of each comment; full: up to ${COMMENT_FULL_MAX_CHARS} characters`),
});

type GetCommentsInput = z.infer<typeof inputSchema>;

interface ThreadedComment {
  id: string
  url: string
  depth: number
  parentCommentId: string | null
  parentUnavailable: boolean
  isAnswer: boolean
  deleted: boolean
  author: string
  postedAt: string
  karma: number
  agreement: number | null
  reactions: ReactionCount[]
  content: ContentSlice
}

type GetCommentsResult =
  | { status: "unavailable", input: string, reason: string }
  | {
    status: "ok"
    post: { id: string, title: string, url: string }
    sort: GetCommentsInput["sort"]
    totalComments: number
    storedCommentCount: number
    offset: number
    nextOffset: number | null
    comments: ThreadedComment[]
  };

const threadProjection = {
  _id: 1, parentCommentId: 1, postedAt: 1, baseScore: 1, afBaseScore: 1,
  answer: 1, retracted: 1, deleted: 1,
} as const;

type ThreadComment = Pick<DbComment, keyof typeof threadProjection>;

function compareComments(sort: GetCommentsInput["sort"], forumType: ForumTypeString) {
  return (a: ThreadComment, b: ThreadComment): number => {
    const byKarma = commentGetKarma(b, forumType) - commentGetKarma(a, forumType);
    const byDate = a.postedAt.getTime() - b.postedAt.getTime();
    const primary = { top: byKarma, new: -byDate, old: byDate }[sort];
    return primary || byDate || a._id.localeCompare(b._id);
  };
}

interface FlattenedNode {
  comment: ThreadComment
  depth: number
}

function flattenThreads(nodes: CommentTreeNode<ThreadComment>[], depth = 0): FlattenedNode[] {
  return nodes.flatMap(node => [{ comment: node.item, depth }, ...flattenThreads(node.children, depth + 1)]);
}

/**
 * The post's comments as the site's default comment view shows them to this
 * reader, minus retracted comments. The page's content is then loaded through
 * the same view, so the two can't disagree. Only the fields needed to build
 * threads are loaded here.
 */
async function loadThreadComments(postId: string, context: ResolverContext): Promise<ThreadComment[]> {
  const selector = await mergeWithDefaultViewSelector(CommentsViews, { postId }, context);
  const comments = await context.Comments.find(selector, {}, threadProjection).fetch();
  return comments.filter(comment => !comment.retracted);
}

async function loadDisplayFields(commentIds: string[], context: ResolverContext) {
  if (!commentIds.length) return {};
  const { data } = await runQuery(AgentApiCommentsContentQuery, { commentIds, limit: commentIds.length }, context);
  return keyBy(data?.comments?.results ?? [], comment => comment._id);
}

interface PageSoFar {
  used: number
  comments: ThreadedComment[]
}

async function getComments(input: GetCommentsInput, context: ResolverContext, charBudget: number | null): Promise<GetCommentsResult> {
  const { forumType } = context;
  const reference = parseItemReference(input.post, forumType);
  if (reference.kind === "comment") {
    return { status: "unavailable", input: input.post, reason: "This is a comment; get_comments takes its post." };
  }
  const resolved = await resolvePostOrComment(reference, context);
  if (resolved.kind !== "post") {
    const reason = resolved.kind === "comment" ? notFoundReason : resolved.reason;
    return { status: "unavailable", input: input.post, reason };
  }
  const post = await context.loaders.Posts.load(resolved.postId);

  const threadComments = await loadThreadComments(post._id, context);
  const listedIds = new Set(threadComments.map(comment => comment._id));
  const threadOrder = flattenThreads(unflattenComments([...threadComments].sort(compareComments(input.sort, forumType))));
  const candidates = threadOrder.slice(input.offset, input.offset + input.limit);
  const displayFieldsById = await loadDisplayFields(candidates.map(({ comment }) => comment._id), context);

  const { comments } = candidates.reduce<PageSoFar>((page, { comment, depth }) => {
    const budgetLeft = remainingBudget(charBudget, page.used);
    if (budgetLeft === 0) {
      return page;
    }
    const displayFields = displayFieldsById[comment._id];
    if (!displayFields) {
      throw new Error(`Comment ${comment._id} is in the thread view but not in the comments query`);
    }
    const content = sliceMarkdown(displayFields.contents?.markdown ?? "", forumType, {
      mode: input.content,
      excerptChars: COMMENT_EXCERPT_CHARS,
      maxChars: minLimit(COMMENT_FULL_MAX_CHARS, budgetLeft),
      offset: 0,
    });
    const threaded: ThreadedComment = {
      id: comment._id,
      url: commentGetAbsolutePageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: comment._id }, forumType),
      depth,
      parentCommentId: comment.parentCommentId,
      parentUnavailable: !!comment.parentCommentId && !listedIds.has(comment.parentCommentId),
      isAnswer: comment.answer,
      deleted: comment.deleted,
      author: displayNameOrAnonymous(displayFields.user),
      postedAt: formatDate(comment.postedAt),
      karma: commentGetKarma(comment, forumType),
      agreement: agreementScore(displayFields.extendedScore),
      reactions: countReactions(displayFields.extendedScore),
      content,
    };
    return { used: page.used + content.markdown.length, comments: [...page.comments, threaded] };
  }, { used: 0, comments: [] });

  const pageEnd = input.offset + comments.length;
  return {
    status: "ok",
    post: { id: post._id, title: post.title, url: postGetAbsolutePageUrl(post, forumType) },
    sort: input.sort,
    totalComments: threadOrder.length,
    storedCommentCount: postGetCommentCount(post, forumType),
    offset: input.offset,
    nextOffset: pageEnd < threadOrder.length ? pageEnd : null,
    comments,
  };
}

function indent(text: string, depth: number): string {
  const prefix = "  ".repeat(depth + 1);
  return text.split("\n").map(line => line ? `${prefix}${line}` : line).join("\n");
}

function renderComment(comment: ThreadedComment): string {
  const header = joinMetadata([
    comment.isAnswer ? `Answer by ${comment.author}` : comment.author,
    comment.postedAt,
    `${comment.karma} karma`,
    comment.agreement !== null && `${comment.agreement} agreement`,
    `id ${comment.id}`,
    comment.parentUnavailable && `reply to comment ${comment.parentCommentId}, which isn't available`,
    comment.url,
  ]);
  const body = comment.deleted ? "[This comment was deleted.]" : renderExcerpt(comment.content);
  const lines = [renderReactions(comment.reactions), body].filter(Boolean).join("\n");
  return `${"  ".repeat(comment.depth)}- ${header}\n${indent(lines, comment.depth)}`;
}

function renderGetComments(result: GetCommentsResult): string {
  if (result.status === "unavailable") {
    return `## ${result.input}\nUnavailable: ${result.reason}`;
  }
  const { post, comments, offset, nextOffset, totalComments, storedCommentCount } = result;
  const storedCount = storedCommentCount === totalComments ? "" : ` (the post's stored comment count is ${storedCommentCount})`;
  const summary = comments.length
    ? `${totalComments} comments${storedCount}; showing ${comments.length} from offset ${offset}, in thread order (sort: ${result.sort}).`
    : `No comments at offset ${offset}; the post has ${totalComments} comments${storedCount}.`;
  const more = nextOffset !== null ? ` More from offset ${nextOffset}.` : "";
  return [
    `## Comments on "${post.title}"`,
    post.url,
    `${summary}${more}`,
    "",
    ...comments.map(renderComment),
  ].join("\n");
}

export const getCommentsOperation = defineAgentApiOperation({
  name: "get_comments",
  title: "Get a post's comments",
  description: "Gets the comment threads on a LessWrong post, with authors, dates, karma, agreement and reactions, sorted and paged. Each comment includes its LessWrong link.",
  inputSchema,
  countItems: () => 1,
  run: (input, { context, charBudget }) => getComments(input, context, charBudget),
  isUnavailable: (result) => result.status === "unavailable",
  render: renderGetComments,
});
