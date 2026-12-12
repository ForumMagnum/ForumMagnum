import { z } from "zod";
import groupBy from "lodash/groupBy";
import keyBy from "lodash/keyBy";
import uniq from "lodash/uniq";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl, postGetCommentCount, postGetKarma } from "@/lib/collections/posts/helpers";
import { commentGetAbsolutePageUrlFromIds, commentGetKarma } from "@/lib/collections/comments/helpers";
import { sequenceGetPageUrl } from "@/lib/collections/sequences/helpers";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { makeAbsolute } from "@/lib/vulcan-lib/utils";
import { runQuery } from "@/server/vulcan-lib/query";
import { asyncFilter } from "@/lib/utils/asyncUtils";
import { defineAgentApiOperation, type OperationResult, type OperationRunContext } from "./operation";
import { commentIsReadable, notFoundReason, parseItemReference, resolvePostOrComment, type ResolvedReference } from "./itemReferences";
import {
  EXCERPT_CHARS,
  ITEM_SEPARATOR,
  agreementScore,
  countReactions,
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  minLimit,
  renderContentSlice,
  renderReactions,
  renderUnavailable,
  renderWithinBudget,
  sliceMarkdown,
} from "./rendering";

const MAX_ITEMS = 50;

const AgentApiFetchPostsQuery = gql(`
  query AgentApiFetchPosts($postIds: [String!], $limit: Int, $withContent: Boolean!, $sequenceId: String) {
    posts(selector: { default: { exactPostIds: $postIds } }, limit: $limit) {
      results {
        _id
        slug
        title
        postedAt
        baseScore
        afBaseScore
        commentCount
        afCommentCount
        af
        isEvent
        groupId
        curatedDate
        frontpageDate
        url
        location
        startTime
        endTime
        user { displayName }
        coauthors { displayName }
        tags { name }
        sequence(sequenceId: $sequenceId) { _id title }
        prevPost(sequenceId: $sequenceId) { _id slug title isEvent groupId }
        nextPost(sequenceId: $sequenceId) { _id slug title isEvent groupId }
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
        afBaseScore
        deleted
        retracted
        extendedScore
        user { displayName }
        post { _id slug title isEvent groupId }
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
  max_chars: z.number().int().min(1000).optional()
    .describe("With content \"full\": the most characters of markdown to return per item. Long responses are cut short regardless, with the offset to continue from."),
  offset: z.number().int().min(0).default(0)
    .describe("With content \"full\": the character offset to start from, to continue a long document"),
});

type FetchInput = z.infer<typeof inputSchema>;

type PostResult = NonNullable<AgentApiFetchPostsQuery["posts"]>["results"][number];
type CommentResult = NonNullable<AgentApiFetchCommentsQuery["comments"]>["results"][number];
type CommentWithPost = CommentResult & { post: NonNullable<CommentResult["post"]> };

/** Room for the note that says where a cut-off item continues. */
const CONTINUATION_NOTE_CHARS = 100;

async function loadPostsInSequence(postIds: string[], sequenceId: string | null, withContent: boolean, context: ResolverContext) {
  const { data } = await runQuery(AgentApiFetchPostsQuery, { postIds, limit: postIds.length, withContent, sequenceId }, context);
  return data?.posts?.results ?? [];
}

/** Keyed by `${postId}:${sequenceId}`, since a post read within a sequence shows that sequence's neighbours. */
async function loadPosts(resolved: ResolvedReference[], withContent: boolean, context: ResolverContext): Promise<Record<string, PostResult>> {
  const posts = resolved.flatMap(item => item.kind === "post" ? [item] : []);
  const bySequence = groupBy(posts, post => post.sequenceId ?? "");
  const loaded = await Promise.all(Object.entries(bySequence).map(async ([sequenceKey, group]) => {
    const results = await loadPostsInSequence(uniq(group.map(post => post.postId)), sequenceKey || null, withContent, context);
    return results.map(post => [`${post._id}:${sequenceKey}`, post] as const);
  }));
  return Object.fromEntries(loaded.flat());
}

async function loadComments(resolved: ResolvedReference[], withContent: boolean, context: ResolverContext): Promise<Record<string, CommentResult>> {
  const commentIds = uniq(resolved.flatMap(item => item.kind === "comment" ? [item.commentId] : []));
  if (!commentIds.length) return {};
  const { data } = await runQuery(AgentApiFetchCommentsQuery, { commentIds, limit: commentIds.length, withContent }, context);
  const readable = await asyncFilter(data?.comments?.results ?? [], comment => commentIsReadable(comment, context));
  return keyBy(readable, comment => comment._id);
}

type LoadedItem =
  | { kind: "post", post: PostResult }
  | { kind: "comment", comment: CommentWithPost }
  | { kind: "unavailable", input: string, reason: string };

function loadedItem(item: ResolvedReference, itemInput: string, postsByKey: Record<string, PostResult>, commentsById: Record<string, CommentResult>): LoadedItem {
  if (item.kind === "unavailable") {
    return { kind: "unavailable", input: itemInput, reason: item.reason };
  }
  if (item.kind === "post") {
    const post = postsByKey[`${item.postId}:${item.sequenceId ?? ""}`];
    return post ? { kind: "post", post } : { kind: "unavailable", input: itemInput, reason: notFoundReason };
  }
  const comment = commentsById[item.commentId];
  const post = comment?.post;
  return post ? { kind: "comment", comment: { ...comment, post } } : { kind: "unavailable", input: itemInput, reason: notFoundReason };
}

function renderPostLink(label: string, post: { _id: string, slug: string, title: string, isEvent: boolean, groupId: string | null }, forumType: ForumTypeString): string {
  return `${label}: [${post.title}](${postGetAbsolutePageUrl(post, forumType)})`;
}

function renderEvent(post: PostResult): string {
  return joinMetadata([
    "Event",
    post.location && `at ${post.location}`,
    post.startTime && `starts ${formatDate(post.startTime)}`,
    post.endTime && `ends ${formatDate(post.endTime)}`,
  ]);
}

function renderSequence(sequence: NonNullable<PostResult["sequence"]>, post: PostResult, forumType: ForumTypeString): string {
  return joinMetadata([
    `Sequence: [${sequence.title}](${makeAbsolute(sequenceGetPageUrl(sequence), forumType)})`,
    post.prevPost && renderPostLink("previous", post.prevPost, forumType),
    post.nextPost && renderPostLink("next", post.nextPost, forumType),
  ]);
}

function renderPostHeader(post: PostResult, forumType: ForumTypeString): string {
  const wordCount = post.contents?.wordCount;
  return [
    `## Post: ${post.title}`,
    postGetAbsolutePageUrl(post, forumType),
    joinMetadata([
      `id ${post._id}`,
      `by ${[post.user, ...(post.coauthors ?? [])].map(displayNameOrAnonymous).join(", ")}`,
      formatDate(post.postedAt),
      `${postGetKarma(post, forumType)} karma`,
      `${postGetCommentCount(post, forumType)} comments`,
      typeof wordCount === "number" && `${wordCount} words`,
      !!post.curatedDate && "Curated",
      post.frontpageDate ? "Frontpage" : "Personal blog",
      post.af && "Alignment Forum",
    ]),
    post.url && `Link post: ${post.url}`,
    post.isEvent && renderEvent(post),
    post.sequence && renderSequence(post.sequence, post, forumType),
    post.tags.length > 0 && `Tags: ${post.tags.map(tag => tag.name).join(", ")}`,
  ].filter(Boolean).join("\n");
}

function renderCommentHeader(comment: CommentWithPost, forumType: ForumTypeString): string {
  const { post } = comment;
  const agreement = agreementScore(comment.extendedScore);
  return [
    `## Comment by ${displayNameOrAnonymous(comment.user)} on "${post.title}"`,
    commentGetAbsolutePageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: comment._id }, forumType),
    joinMetadata([
      `id ${comment._id}`,
      formatDate(comment.postedAt),
      `${commentGetKarma(comment, forumType)} karma`,
      agreement !== null && `${agreement} agreement`,
      comment.parentCommentId ? `reply to comment ${comment.parentCommentId}` : "top-level comment",
      `post ${post._id}`,
    ]),
    renderReactions(countReactions(comment.extendedScore)),
  ].filter(Boolean).join("\n");
}

/**
 * An item's header followed by as much of its content as was asked for and
 * fits in what is left of the response. Null if less than an excerpt fits.
 */
function renderWithContent(header: string, markdown: string, input: FetchInput, budgetLeft: number | null, forumType: ForumTypeString): string | null {
  if (input.content === "summary") {
    return header;
  }
  const contentBudget = budgetLeft === null ? null : budgetLeft - header.length - CONTINUATION_NOTE_CHARS;
  if (contentBudget !== null && contentBudget < EXCERPT_CHARS) {
    return null;
  }
  const slice = sliceMarkdown(markdown, forumType, {
    mode: input.content,
    excerptChars: EXCERPT_CHARS,
    maxChars: minLimit(input.max_chars ?? null, contentBudget),
    offset: input.offset,
  });
  return [header, renderContentSlice(slice)].filter(Boolean).join("\n");
}

function renderLoadedItem(item: LoadedItem, input: FetchInput, budgetLeft: number | null, forumType: ForumTypeString): string | null {
  switch (item.kind) {
    case "post":
      return renderWithContent(renderPostHeader(item.post, forumType), item.post.contents?.markdown ?? "", input, budgetLeft, forumType);
    case "comment":
      return renderWithContent(renderCommentHeader(item.comment, forumType), item.comment.contents?.markdown ?? "", input, budgetLeft, forumType);
    case "unavailable":
      return renderUnavailable(item.input, item.reason);
  }
}

async function fetchItems(input: FetchInput, { context, charBudget }: OperationRunContext): Promise<OperationResult> {
  const { forumType } = context;
  const resolved = await Promise.all(input.items.map(item => resolvePostOrComment(parseItemReference(item, forumType), context)));
  const withContent = input.content !== "summary";
  const [postsByKey, commentsById] = await Promise.all([
    loadPosts(resolved, withContent, context),
    loadComments(resolved, withContent, context),
  ]);
  const loaded = resolved.map((item, index) => loadedItem(item, input.items[index], postsByKey, commentsById));
  const rendered = renderWithinBudget(loaded, charBudget, ITEM_SEPARATOR, (item, budgetLeft) => renderLoadedItem(item, input, budgetLeft, forumType));
  const leftOut = loaded.length - rendered.length;
  const notFetched = leftOut > 0
    ? [`## Not fetched\nThe response is full: the last ${leftOut} of the ${loaded.length} items were left out. Fetch them in another call.`]
    : [];
  return {
    status: loaded.every(item => item.kind === "unavailable") ? "unavailable" : "ok",
    text: [...rendered, ...notFetched].join(ITEM_SEPARATOR),
  };
}

export const fetchOperation = defineAgentApiOperation({
  name: "fetch",
  title: "Fetch LessWrong posts and comments",
  description: `Fetches up to ${MAX_ITEMS} LessWrong posts or comments by ID or URL, as metadata only, an excerpt, or full markdown. Each item includes its LessWrong link.`,
  inputSchema,
  run: fetchItems,
});
