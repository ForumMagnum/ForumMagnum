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
import { defineAgentApiOperation, type OperationResult, type OperationRunContext } from "./operation";
import { commentIsShown, notFoundReason, parseItemReference, resolvePostOrComment } from "./itemReferences";
import {
  agreementScore,
  countReactions,
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  renderExcerpt,
  renderReactions,
  renderUnavailable,
  renderWithinBudget,
  sliceMarkdown,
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

const threadProjection = {
  _id: 1, parentCommentId: 1, postedAt: 1, baseScore: 1, afBaseScore: 1,
  answer: 1, retracted: 1, deleted: 1,
} as const;

type ThreadComment = Pick<DbComment, keyof typeof threadProjection>;
type CommentDisplayFields = NonNullable<AgentApiCommentsContentQuery["comments"]>["results"][number];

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
 * reader, minus the ones the tools leave out. The page's content is then
 * loaded through the same view, so the two can't disagree. Only the fields
 * needed to build threads are loaded here.
 */
async function loadThreadComments(postId: string, context: ResolverContext): Promise<ThreadComment[]> {
  const selector = await mergeWithDefaultViewSelector(CommentsViews, { postId }, context);
  const comments = await context.Comments.find(selector, {}, threadProjection).fetch();
  return comments.filter(commentIsShown);
}

async function loadDisplayFields(commentIds: string[], context: ResolverContext): Promise<Record<string, CommentDisplayFields>> {
  if (!commentIds.length) return {};
  const { data } = await runQuery(AgentApiCommentsContentQuery, { commentIds, limit: commentIds.length }, context);
  return keyBy(data?.comments?.results ?? [], comment => comment._id);
}

function indent(text: string, depth: number): string {
  const prefix = "  ".repeat(depth + 1);
  return text.split("\n").map(line => line ? `${prefix}${line}` : line).join("\n");
}

interface CommentsPage {
  post: DbPost
  listedIds: Set<string>
  displayFieldsById: Record<string, CommentDisplayFields>
  content: GetCommentsInput["content"]
  forumType: ForumTypeString
}

function renderComment({ comment, depth }: FlattenedNode, { post, listedIds, displayFieldsById, content, forumType }: CommentsPage): string {
  const displayFields = displayFieldsById[comment._id];
  if (!displayFields) {
    throw new Error(`Comment ${comment._id} is in the thread view but not in the comments query`);
  }
  const author = displayNameOrAnonymous(displayFields.user);
  const agreement = agreementScore(displayFields.extendedScore);
  const parentUnavailable = !!comment.parentCommentId && !listedIds.has(comment.parentCommentId);
  const header = joinMetadata([
    comment.answer ? `Answer by ${author}` : author,
    formatDate(comment.postedAt),
    `${commentGetKarma(comment, forumType)} karma`,
    agreement !== null && `${agreement} agreement`,
    `id ${comment._id}`,
    parentUnavailable && `reply to comment ${comment.parentCommentId}, which isn't available`,
    commentGetAbsolutePageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: comment._id }, forumType),
  ]);
  const body = sliceMarkdown(displayFields.contents?.markdown ?? "", forumType, {
    mode: content,
    excerptChars: COMMENT_EXCERPT_CHARS,
    maxChars: COMMENT_FULL_MAX_CHARS,
    offset: 0,
  });
  const lines = [renderReactions(countReactions(displayFields.extendedScore)), renderExcerpt(body)].filter(Boolean).join("\n");
  return `${"  ".repeat(depth)}- ${header}\n${indent(lines, depth)}`;
}

async function getComments(input: GetCommentsInput, { context, charBudget }: OperationRunContext): Promise<OperationResult> {
  const { forumType } = context;
  const reference = parseItemReference(input.post, forumType);
  if (reference.kind === "comment") {
    return { status: "unavailable", text: renderUnavailable(input.post, "This is a comment; get_comments takes its post.") };
  }
  const resolved = await resolvePostOrComment(reference, context);
  if (resolved.kind !== "post") {
    const reason = resolved.kind === "comment" ? notFoundReason : resolved.reason;
    return { status: "unavailable", text: renderUnavailable(input.post, reason) };
  }
  const post = await context.loaders.Posts.load(resolved.postId);

  const threadComments = await loadThreadComments(post._id, context);
  const threadOrder = flattenThreads(unflattenComments([...threadComments].sort(compareComments(input.sort, forumType))));
  const candidates = threadOrder.slice(input.offset, input.offset + input.limit);
  const page: CommentsPage = {
    post,
    listedIds: new Set(threadComments.map(comment => comment._id)),
    displayFieldsById: await loadDisplayFields(candidates.map(({ comment }) => comment._id), context),
    content: input.content,
    forumType,
  };
  const comments = renderWithinBudget(candidates, charBudget, "\n", node => renderComment(node, page));

  const totalComments = threadOrder.length;
  const storedCommentCount = postGetCommentCount(post, forumType);
  const storedCount = storedCommentCount === totalComments ? "" : ` (the post's stored comment count is ${storedCommentCount})`;
  const summary = comments.length
    ? `${totalComments} comments${storedCount}; showing ${comments.length} from offset ${input.offset}, in thread order (sort: ${input.sort}).`
    : `No comments at offset ${input.offset}; the post has ${totalComments} comments${storedCount}.`;
  const pageEnd = input.offset + comments.length;
  const more = pageEnd < totalComments ? ` More from offset ${pageEnd}.` : "";
  return {
    status: "ok",
    text: [
      `## Comments on "${post.title}"`,
      postGetAbsolutePageUrl(post, forumType),
      `${summary}${more}`,
      "",
      ...comments,
    ].join("\n"),
  };
}

export const getCommentsOperation = defineAgentApiOperation({
  name: "get_comments",
  title: "Get a post's comments",
  description: "Gets the comment threads on a LessWrong post, with authors, dates, karma, agreement and reactions, sorted and paged. Each comment includes its LessWrong link.",
  inputSchema,
  run: getComments,
});
