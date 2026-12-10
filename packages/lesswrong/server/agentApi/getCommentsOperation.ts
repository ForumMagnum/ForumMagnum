import { z } from "zod";
import keyBy from "lodash/keyBy";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl } from "@/lib/collections/posts/helpers";
import { commentGetAbsolutePageUrlFromIds } from "@/lib/collections/comments/helpers";
import { unflattenComments, type CommentTreeNode } from "@/lib/utils/unflatten";
import { asyncFilter } from "@/lib/utils/asyncUtils";
import { runQuery } from "@/server/vulcan-lib/query";
import { defineAgentApiOperation } from "./operation";
import { commentIsAgentReadable, parseItemReference, resolvePostOrComment } from "./itemReferences";
import {
  agreementScore,
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  renderContentSlice,
  sliceMarkdown,
  type ContentSlice,
} from "./rendering";

const COMMENT_EXCERPT_CHARS = 500;
const COMMENT_FULL_MAX_CHARS = 20_000;
const MAX_LIMIT = 200;

const AgentApiCommentsContentQuery = gql(`
  query AgentApiCommentsContent($commentIds: [String!], $limit: Int) {
    comments(selector: { default: { commentIds: $commentIds } }, limit: $limit) {
      results {
        _id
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
  author: string
  postedAt: string
  karma: number
  agreement: number | null
  content: ContentSlice
}

type GetCommentsResult =
  | { status: "unavailable", input: string, reason: string }
  | {
    status: "ok"
    post: { id: string, title: string, url: string }
    sort: GetCommentsInput["sort"]
    totalComments: number
    siteCommentCount: number
    offset: number
    nextOffset: number | null
    comments: ThreadedComment[]
  };

const commentSorts: Record<GetCommentsInput["sort"], (a: DbComment, b: DbComment) => number> = {
  top: (a, b) => b.baseScore - a.baseScore,
  new: (a, b) => b.postedAt.getTime() - a.postedAt.getTime(),
  old: (a, b) => a.postedAt.getTime() - b.postedAt.getTime(),
};

interface FlattenedNode {
  comment: DbComment
  depth: number
}

function flattenThreads(nodes: CommentTreeNode<DbComment>[], depth = 0): FlattenedNode[] {
  return nodes.flatMap(node => [{ comment: node.item, depth }, ...flattenThreads(node.children, depth + 1)]);
}

async function getComments(input: GetCommentsInput, context: ResolverContext): Promise<GetCommentsResult> {
  const { forumType } = context;
  const resolved = await resolvePostOrComment(parseItemReference(input.post, forumType), context);
  if (resolved.kind !== "post") {
    const reason = resolved.kind === "comment" ? "This is a comment, not a post." : resolved.reason;
    return { status: "unavailable", input: input.post, reason };
  }
  const { post } = resolved;

  const allComments = await context.Comments.find({ postId: post._id }).fetch();
  const readableComments = await asyncFilter(allComments, comment => commentIsAgentReadable(comment, context));
  const readableIds = new Set(readableComments.map(comment => comment._id));
  const threads = unflattenComments([...readableComments].sort(commentSorts[input.sort]));
  const threadOrder = flattenThreads(threads);
  const pageEnd = Math.min(input.offset + input.limit, threadOrder.length);
  const page = threadOrder.slice(input.offset, pageEnd);

  const pageIds = page.map(({ comment }) => comment._id);
  const { data } = pageIds.length
    ? await runQuery(AgentApiCommentsContentQuery, { commentIds: pageIds, limit: pageIds.length }, context)
    : { data: null };
  const displayFieldsById = keyBy(data?.comments?.results ?? [], comment => comment._id);

  const comments = page.flatMap(({ comment, depth }): ThreadedComment[] => {
    const displayFields = displayFieldsById[comment._id];
    if (!displayFields) {
      return [];
    }
    const markdown = displayFields.contents?.markdown ?? "";
    return [{
      id: comment._id,
      url: commentGetAbsolutePageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: comment._id }, forumType),
      depth,
      parentCommentId: comment.parentCommentId,
      parentUnavailable: !!comment.parentCommentId && !readableIds.has(comment.parentCommentId),
      isAnswer: comment.answer,
      author: displayNameOrAnonymous(displayFields.user),
      postedAt: formatDate(comment.postedAt),
      karma: comment.baseScore,
      agreement: agreementScore(comment.extendedScore),
      content: sliceMarkdown(markdown, forumType, {
        mode: input.content,
        excerptChars: COMMENT_EXCERPT_CHARS,
        maxChars: COMMENT_FULL_MAX_CHARS,
        offset: 0,
      }),
    }];
  });

  return {
    status: "ok",
    post: { id: post._id, title: post.title, url: postGetAbsolutePageUrl(post, forumType) },
    sort: input.sort,
    totalComments: readableComments.length,
    siteCommentCount: post.commentCount,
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
  const continuation = `To read the rest, fetch "${comment.id}" with content "full" and offset ${comment.content.end}.`;
  return `${"  ".repeat(comment.depth)}- ${header}\n${indent(renderContentSlice(comment.content, continuation), comment.depth)}`;
}

function renderGetComments(result: GetCommentsResult): string {
  if (result.status === "unavailable") {
    return `## ${result.input}\nUnavailable: ${result.reason}`;
  }
  const { post, comments, offset, nextOffset, totalComments, siteCommentCount } = result;
  const siteCount = siteCommentCount === totalComments ? "" : ` (the site, which counts by slightly different rules, shows ${siteCommentCount})`;
  const summary = comments.length
    ? `${totalComments} readable comments${siteCount}; showing ${comments.length} from offset ${offset}, in thread order (sort: ${result.sort}).`
    : `No comments at offset ${offset}; the post has ${totalComments} readable comments${siteCount}.`;
  const more = nextOffset !== null ? ` For more, call get_comments with offset ${nextOffset}.` : "";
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
  description: "Gets the comment threads on a LessWrong post, with authors, dates, karma and agreement, sorted and paged. Each comment includes its LessWrong link.",
  inputSchema,
  countItems: () => 1,
  run: (input, { context }) => getComments(input, context),
  render: renderGetComments,
});
