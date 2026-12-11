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
import { defineAgentApiOperation, formatRetryAfter } from "./operation";
import { notFoundReason, parseItemReference, postIsReadable, resolvePostOrComment, type ResolvedReference } from "./itemReferences";
import {
  EXCERPT_CHARS,
  ITEM_SEPARATOR,
  agreementScore,
  countReactions,
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  minLimit,
  remainingBudget,
  renderContentSlice,
  renderReactions,
  sliceMarkdown,
  type ContentSlice,
  type ReactionCount,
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

interface PostLink {
  title: string
  url: string
}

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
  curated: boolean
  frontpage: boolean
  linkUrl: string | null
  event: { location: string | null, start: string | null, end: string | null } | null
  tags: string[]
  sequence: { title: string, url: string, previous: PostLink | null, next: PostLink | null } | null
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
  reactions: ReactionCount[]
  parentCommentId: string | null
  post: { id: string, title: string, url: string }
  content: ContentSlice | null
}

type FetchResultItem =
  | FetchedPost
  | FetchedComment
  | { type: "unavailable", input: string, reason: string }
  | { type: "rate_limited", input: string, retryAfterSeconds: number };

type PostResult = NonNullable<AgentApiFetchPostsQuery["posts"]>["results"][number];
type CommentResult = NonNullable<AgentApiFetchCommentsQuery["comments"]>["results"][number];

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

async function loadComments(resolved: ResolvedReference[], withContent: boolean, context: ResolverContext) {
  const commentIds = uniq(resolved.flatMap(item => item.kind === "comment" ? [item.commentId] : []));
  if (!commentIds.length) return {};
  const { data } = await runQuery(AgentApiFetchCommentsQuery, { commentIds, limit: commentIds.length, withContent }, context);
  const comments = (data?.comments?.results ?? []).filter(comment => !comment.retracted);
  const readable = await Promise.all(comments.map(async comment => {
    const post = comment.postId ? await context.loaders.Posts.load(comment.postId) : null;
    return post && await postIsReadable(post, context) ? [comment] : [];
  }));
  return keyBy(readable.flat(), comment => comment._id);
}

interface SlicesSoFar {
  used: number
  slices: Array<ContentSlice | null>
}

/** Slices each item's content in turn, spending one character budget across the whole response. */
function sliceContents(markdowns: Array<string | null>, input: FetchInput, charBudget: number | null, forumType: ForumTypeString): Array<ContentSlice | null> {
  const mode = input.content;
  if (mode === "summary") {
    return markdowns.map(() => null);
  }
  const { slices } = markdowns.reduce<SlicesSoFar>(({ used, slices: previous }, markdown) => {
    if (markdown === null) {
      return { used, slices: [...previous, null] };
    }
    const maxChars = minLimit(input.max_chars ?? null, remainingBudget(charBudget, used));
    const slice = sliceMarkdown(markdown, forumType, { mode, excerptChars: EXCERPT_CHARS, maxChars, offset: input.offset });
    return { used: used + slice.markdown.length, slices: [...previous, slice] };
  }, { used: 0, slices: [] });
  return slices;
}

function postLink(post: { _id: string, slug: string, title: string, isEvent: boolean, groupId: string | null }, forumType: ForumTypeString): PostLink {
  return { title: post.title, url: postGetAbsolutePageUrl(post, forumType) };
}

function toFetchedPost(post: PostResult, itemInput: string, content: ContentSlice | null, forumType: ForumTypeString): FetchedPost {
  const { sequence } = post;
  return {
    type: "post",
    input: itemInput,
    id: post._id,
    url: postGetAbsolutePageUrl(post, forumType),
    title: post.title,
    authors: [post.user, ...(post.coauthors ?? [])].map(displayNameOrAnonymous),
    postedAt: formatDate(post.postedAt),
    karma: postGetKarma(post, forumType),
    commentCount: postGetCommentCount(post, forumType),
    alignmentForum: post.af,
    curated: !!post.curatedDate,
    frontpage: !!post.frontpageDate,
    linkUrl: post.url ?? null,
    event: post.isEvent
      ? { location: post.location ?? null, start: post.startTime ? formatDate(post.startTime) : null, end: post.endTime ? formatDate(post.endTime) : null }
      : null,
    tags: post.tags.map(tag => tag.name),
    sequence: sequence
      ? {
        title: sequence.title,
        url: makeAbsolute(sequenceGetPageUrl(sequence), forumType),
        previous: post.prevPost ? postLink(post.prevPost, forumType) : null,
        next: post.nextPost ? postLink(post.nextPost, forumType) : null,
      }
      : null,
    wordCount: post.contents?.wordCount ?? null,
    content,
  };
}

function toFetchedComment(comment: CommentResult & { post: NonNullable<CommentResult["post"]> }, itemInput: string, content: ContentSlice | null, forumType: ForumTypeString): FetchedComment {
  return {
    type: "comment",
    input: itemInput,
    id: comment._id,
    url: commentGetAbsolutePageUrlFromIds({ postId: comment.post._id, postSlug: comment.post.slug, commentId: comment._id }, forumType),
    author: displayNameOrAnonymous(comment.user),
    postedAt: formatDate(comment.postedAt),
    karma: commentGetKarma(comment, forumType),
    agreement: agreementScore(comment.extendedScore),
    reactions: countReactions(comment.extendedScore),
    parentCommentId: comment.parentCommentId ?? null,
    post: { id: comment.post._id, title: comment.post.title, url: postGetAbsolutePageUrl(comment.post, forumType) },
    content,
  };
}

type LoadedItem =
  | { kind: "post", post: PostResult }
  | { kind: "comment", comment: CommentResult & { post: NonNullable<CommentResult["post"]> } }
  | { kind: "unavailable", reason: string };

function loadedItem(item: ResolvedReference, postsByKey: Record<string, PostResult>, commentsById: Record<string, CommentResult>): LoadedItem {
  if (item.kind === "unavailable") {
    return item;
  }
  if (item.kind === "post") {
    const post = postsByKey[`${item.postId}:${item.sequenceId ?? ""}`];
    return post ? { kind: "post", post } : { kind: "unavailable", reason: notFoundReason };
  }
  const comment = commentsById[item.commentId];
  const post = comment?.post;
  return post ? { kind: "comment", comment: { ...comment, post } } : { kind: "unavailable", reason: notFoundReason };
}

function loadedMarkdown(item: LoadedItem): string | null {
  switch (item.kind) {
    case "post":
      return item.post.contents?.markdown ?? "";
    case "comment":
      return item.comment.contents?.markdown ?? "";
    case "unavailable":
      return null;
  }
}

async function fetchItems(
  input: FetchInput,
  context: ResolverContext,
  allowedItems: number,
  retryAfterSeconds: number | null,
  charBudget: number | null,
): Promise<FetchResultItem[]> {
  const { forumType } = context;
  const allowedInputs = input.items.slice(0, allowedItems);
  const refusedInputs = input.items.slice(allowedItems);
  const resolved = await Promise.all(allowedInputs.map(item => resolvePostOrComment(parseItemReference(item, forumType), context)));
  const withContent = input.content !== "summary";
  const [postsByKey, commentsById] = await Promise.all([
    loadPosts(resolved, withContent, context),
    loadComments(resolved, withContent, context),
  ]);
  const loaded = resolved.map(item => loadedItem(item, postsByKey, commentsById));
  const contents = sliceContents(loaded.map(loadedMarkdown), input, charBudget, forumType);

  const fetched = loaded.map((item, index): FetchResultItem => {
    const itemInput = allowedInputs[index];
    switch (item.kind) {
      case "post":
        return toFetchedPost(item.post, itemInput, contents[index], forumType);
      case "comment":
        return toFetchedComment(item.comment, itemInput, contents[index], forumType);
      case "unavailable":
        return { type: "unavailable", input: itemInput, reason: item.reason };
    }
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

function renderEvent(event: NonNullable<FetchedPost["event"]>): string {
  return joinMetadata([
    "Event",
    event.location && `at ${event.location}`,
    event.start && `starts ${event.start}`,
    event.end && `ends ${event.end}`,
  ]);
}

function renderSequence(sequence: NonNullable<FetchedPost["sequence"]>): string {
  return joinMetadata([
    `Sequence: [${sequence.title}](${sequence.url})`,
    sequence.previous && `previous: [${sequence.previous.title}](${sequence.previous.url})`,
    sequence.next && `next: [${sequence.next.title}](${sequence.next.url})`,
  ]);
}

function renderPost(item: FetchedPost): string {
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
      item.curated && "Curated",
      item.frontpage ? "Frontpage" : "Personal blog",
      item.alignmentForum && "Alignment Forum",
    ]),
    item.linkUrl && `Link post: ${item.linkUrl}`,
    item.event && renderEvent(item.event),
    item.sequence && renderSequence(item.sequence),
    item.tags.length > 0 && `Tags: ${item.tags.join(", ")}`,
    item.content && renderContentSlice(item.content),
  ].filter(Boolean).join("\n");
}

function renderComment(item: FetchedComment): string {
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
    renderReactions(item.reactions),
    item.content && renderContentSlice(item.content),
  ].filter(Boolean).join("\n");
}

function renderItem(item: FetchResultItem): string {
  switch (item.type) {
    case "post":
      return renderPost(item);
    case "comment":
      return renderComment(item);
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
  run: (input, { context, allowedItems, retryAfterSeconds, charBudget }) => fetchItems(input, context, allowedItems, retryAfterSeconds, charBudget),
  isUnavailable: (items) => items.every(item => item.type === "unavailable"),
  render: (items) => items.map(renderItem).join(ITEM_SEPARATOR),
});
