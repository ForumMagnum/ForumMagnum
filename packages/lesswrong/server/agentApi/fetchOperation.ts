import { z } from "zod";
import keyBy from "lodash/keyBy";
import uniq from "lodash/uniq";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl } from "@/lib/collections/posts/helpers";
import { commentGetAbsolutePageUrlFromIds } from "@/lib/collections/comments/helpers";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { runQuery } from "@/server/vulcan-lib/query";
import { defineAgentApiOperation, formatRetryAfter } from "./operation";
import { parseItemReference, resolvePostOrComment, type ResolvedItem } from "./itemReferences";
import {
  EXCERPT_CHARS,
  ITEM_SEPARATOR,
  agreementScore,
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  renderContentSlice,
  sliceMarkdown,
  type ContentSlice,
} from "./rendering";

const MAX_ITEMS = 50;

const AgentApiFetchPostsQuery = gql(`
  query AgentApiFetchPosts($postIds: [String!], $limit: Int, $withContent: Boolean!) {
    posts(selector: { default: { exactPostIds: $postIds } }, limit: $limit) {
      results {
        _id
        slug
        title
        postedAt
        baseScore
        commentCount
        af
        isEvent
        groupId
        user { displayName }
        coauthors { displayName }
        tags { name }
        contents @include(if: $withContent) {
          markdown
          wordCount
        }
      }
    }
  }
`);

const AgentApiFetchCommentsQuery = gql(`
  query AgentApiFetchComments($commentIds: [String!], $limit: Int, $withContent: Boolean!) {
    comments(selector: { default: { commentIds: $commentIds } }, limit: $limit) {
      results {
        _id
        postId
        parentCommentId
        postedAt
        baseScore
        extendedScore
        user { displayName }
        post { _id slug title }
        contents @include(if: $withContent) {
          markdown
        }
      }
    }
  }
`);

const inputSchema = z.object({
  items: z.array(z.string()).min(1).max(MAX_ITEMS)
    .describe(`Up to ${MAX_ITEMS} posts or comments, each as an ID, a post slug, or a LessWrong or Alignment Forum URL`),
  content: z.enum(["summary", "excerpt", "full"]).default("excerpt")
    .describe(`summary: metadata only; excerpt: the first ~${EXCERPT_CHARS} characters of markdown; full: the markdown text`),
  max_chars: z.number().int().min(1000).max(100_000).default(20_000)
    .describe("With content \"full\": the most characters of markdown returned per item"),
  offset: z.number().int().min(0).default(0)
    .describe("With content \"full\": the character offset to start from, to continue a long document"),
});

type FetchInput = z.infer<typeof inputSchema>;

interface FetchedPost {
  type: "post"
  input: string
  id: string
  url: string
  title: string
  authors: string[]
  postedAt: string
  karma: number
  commentCount: number
  alignmentForum: boolean
  tags: string[]
  wordCount: number | null
  content: ContentSlice | null
}

interface FetchedComment {
  type: "comment"
  input: string
  id: string
  url: string
  author: string
  postedAt: string
  karma: number
  agreement: number | null
  parentCommentId: string | null
  post: { id: string, title: string, url: string }
  content: ContentSlice | null
}

type FetchResultItem =
  | FetchedPost
  | FetchedComment
  | { type: "unavailable", input: string, reason: string }
  | { type: "rate_limited", input: string, retryAfterSeconds: number };

function sliceOptions(input: FetchInput) {
  return { excerptChars: EXCERPT_CHARS, maxChars: input.max_chars, offset: input.offset };
}

function contentSliceFor(markdown: string | null | undefined, input: FetchInput, forumType: ForumTypeString): ContentSlice | null {
  if (input.content === "summary") {
    return null;
  }
  return sliceMarkdown(markdown ?? "", forumType, { mode: input.content, ...sliceOptions(input) });
}

async function loadPosts(postIds: string[], withContent: boolean, context: ResolverContext) {
  if (!postIds.length) return {};
  const { data } = await runQuery(AgentApiFetchPostsQuery, { postIds, limit: postIds.length, withContent }, context);
  return keyBy(data?.posts?.results ?? [], post => post._id);
}

async function loadComments(commentIds: string[], withContent: boolean, context: ResolverContext) {
  if (!commentIds.length) return {};
  const { data } = await runQuery(AgentApiFetchCommentsQuery, { commentIds, limit: commentIds.length, withContent }, context);
  return keyBy(data?.comments?.results ?? [], comment => comment._id);
}

function resolvedIds(resolved: ResolvedItem[], kind: "post" | "comment"): string[] {
  return uniq(resolved.flatMap(item => {
    if (kind === "post" && item.kind === "post") return [item.post._id];
    if (kind === "comment" && item.kind === "comment") return [item.comment._id];
    return [];
  }));
}

async function fetchItems(input: FetchInput, context: ResolverContext, allowedItems: number, retryAfterSeconds: number | null): Promise<FetchResultItem[]> {
  const { forumType } = context;
  const allowedInputs = input.items.slice(0, allowedItems);
  const refusedInputs = input.items.slice(allowedItems);
  const resolved = await Promise.all(allowedInputs.map(item => resolvePostOrComment(parseItemReference(item, forumType), context)));
  const withContent = input.content !== "summary";
  const [postsById, commentsById] = await Promise.all([
    loadPosts(resolvedIds(resolved, "post"), withContent, context),
    loadComments(resolvedIds(resolved, "comment"), withContent, context),
  ]);

  const fetched = allowedInputs.map((itemInput, index): FetchResultItem => {
    const item = resolved[index];
    if (item.kind === "unavailable") {
      return { type: "unavailable", input: itemInput, reason: item.reason };
    }
    if (item.kind === "post") {
      const post = postsById[item.post._id];
      if (!post) {
        return { type: "unavailable", input: itemInput, reason: "Not found, or not publicly visible." };
      }
      return {
        type: "post",
        input: itemInput,
        id: post._id,
        url: postGetAbsolutePageUrl(post, forumType),
        title: post.title,
        authors: [post.user, ...(post.coauthors ?? [])].map(displayNameOrAnonymous),
        postedAt: formatDate(post.postedAt),
        karma: post.baseScore,
        commentCount: post.commentCount,
        alignmentForum: post.af,
        tags: post.tags.map(tag => tag.name),
        wordCount: post.contents?.wordCount ?? null,
        content: contentSliceFor(post.contents?.markdown, input, forumType),
      };
    }
    const comment = commentsById[item.comment._id];
    if (!comment?.post) {
      return { type: "unavailable", input: itemInput, reason: "Not found, or not publicly visible." };
    }
    const postUrl = postGetAbsolutePageUrl(comment.post, forumType);
    return {
      type: "comment",
      input: itemInput,
      id: comment._id,
      url: commentGetAbsolutePageUrlFromIds({ postId: comment.post._id, postSlug: comment.post.slug, commentId: comment._id }, forumType),
      author: displayNameOrAnonymous(comment.user),
      postedAt: formatDate(comment.postedAt),
      karma: comment.baseScore ?? 0,
      agreement: agreementScore(comment.extendedScore),
      parentCommentId: comment.parentCommentId ?? null,
      post: { id: comment.post._id, title: comment.post.title, url: postUrl },
      content: contentSliceFor(comment.contents?.markdown, input, forumType),
    };
  });

  return [...fetched, ...rateLimitedItems(refusedInputs, retryAfterSeconds)];
}

function rateLimitedItems(refusedInputs: string[], retryAfterSeconds: number | null): FetchResultItem[] {
  if (refusedInputs.length === 0) {
    return [];
  }
  if (retryAfterSeconds === null) {
    throw new Error("Items were refused by the rate limit without a retry time");
  }
  return refusedInputs.map(itemInput => ({ type: "rate_limited", input: itemInput, retryAfterSeconds }));
}

function continuationHint(item: FetchedPost | FetchedComment, slice: ContentSlice): string {
  if (slice.end >= slice.total) {
    return "End of document.";
  }
  return `To continue, fetch "${item.id}" with content "full" and offset ${slice.end}.`;
}

function renderContent(item: FetchedPost | FetchedComment): string | null {
  return item.content ? renderContentSlice(item.content, continuationHint(item, item.content)) : null;
}

function renderItem(item: FetchResultItem): string {
  switch (item.type) {
    case "post":
      return [
        `## Post: ${item.title}`,
        item.url,
        joinMetadata([
          `id ${item.id}`,
          `by ${item.authors.join(", ")}`,
          item.postedAt,
          `${item.karma} karma`,
          `${item.commentCount} comments`,
          item.wordCount !== null && `${item.wordCount} words`,
          item.alignmentForum && "Alignment Forum",
        ]),
        item.tags.length > 0 && `Tags: ${item.tags.join(", ")}`,
        renderContent(item),
      ].filter(Boolean).join("\n");
    case "comment":
      return [
        `## Comment by ${item.author} on "${item.post.title}"`,
        item.url,
        joinMetadata([
          `id ${item.id}`,
          item.postedAt,
          `${item.karma} karma`,
          item.agreement !== null && `${item.agreement} agreement`,
          item.parentCommentId ? `reply to comment ${item.parentCommentId}` : "top-level comment",
          `post ${item.post.id}`,
        ]),
        renderContent(item),
      ].filter(Boolean).join("\n");
    case "unavailable":
      return `## ${item.input}\nUnavailable: ${item.reason}`;
    case "rate_limited":
      return `## ${item.input}\nNot fetched: rate limit reached. Retry in ${formatRetryAfter(item.retryAfterSeconds)}.`;
  }
}

export const fetchOperation = defineAgentApiOperation({
  name: "fetch",
  title: "Fetch LessWrong posts and comments",
  description: `Fetches up to ${MAX_ITEMS} LessWrong posts or comments by ID or URL, as metadata only, an excerpt, or full markdown. Each item includes its LessWrong link.`,
  inputSchema,
  countItems: (input) => input.items.length,
  run: (input, { context, allowedItems, retryAfterSeconds }) => fetchItems(input, context, allowedItems, retryAfterSeconds),
  render: (items) => items.map(renderItem).join(ITEM_SEPARATOR),
});
