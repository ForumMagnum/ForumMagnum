import { gateway, tool, type ToolSet } from "ai";
import { z } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { userGetDisplayName } from "@/lib/collections/users/helpers";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { asyncFilter } from "@/lib/utils/asyncUtils";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { getEmbeddingsFromApi as getPostSearchEmbeddings } from "@/server/embeddings";
import { getEmbeddingsFromApi as getCommentSearchEmbeddings } from "@/server/voyage/client";
import { commentIsPubliclyVisible, postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import type { AgentApiInvocation, AgentApiOperation } from "@/server/agentApi/operation";
import { parseItemReference } from "@/server/agentApi/itemReferences";
import { fetchOperation } from "@/server/agentApi/fetchOperation";
import { getCommentsOperation } from "@/server/agentApi/getCommentsOperation";
import { getUserOperation } from "@/server/agentApi/getUserOperation";
import { getTagOperation } from "@/server/agentApi/getTagOperation";
import { fetchPublicMarkdown, getPublicMarkdownPath } from "./publicMarkdown";

const SEMANTIC_SEARCH_RESULT_LIMIT = 10;
const POST_TOP_COMMENTS = 20;
/** The most characters one read gives the model. A post's top comments take their share out of it. */
const READ_CHARS = 60_000;
const POST_TOP_COMMENTS_CHARS = 15_000;
const COMMENT_SNIPPET_CHARACTERS = 300;

const searchLessWrongInputSchema = z.object({
  query: z.string(),
  type: z.enum(["posts", "comments", "tags", "users", "sequences"]).optional()
    .describe("Only return this kind of result"),
});

const semanticSearchLessWrongInputSchema = z.object({
  query: z.string(),
  type: z.enum(["posts", "comments"]),
});

const readLessWrongInputSchema = z.object({
  url: z.string(),
});

export function getLlmTools(context: ResolverContext): ToolSet {
  return {
    parallel_search: gateway.tools.parallelSearch(),
    browserbase_fetch: gateway.tools.browserbaseFetch({ format: "markdown" }),
    searchLessWrong: tool({
      description: "Keyword search over LessWrong posts, comments, wiki pages, users and sequences. Returns Markdown with links you can open with readLessWrong.",
      inputSchema: searchLessWrongInputSchema,
      execute: searchLessWrong,
    }),
    semanticSearchLessWrong: tool({
      description: "Search LessWrong posts or comments by meaning rather than exact words. Comment coverage is partial, mostly comments from 2023 onward.",
      inputSchema: semanticSearchLessWrongInputSchema,
      execute: (input) => semanticSearchLessWrong(input, context),
    }),
    readLessWrong: tool({
      description: "Read a LessWrong page as Markdown: a post, comment, wiki page or sequence. Takes a LessWrong URL or path. Use this rather than browserbase_fetch for LessWrong pages.",
      inputSchema: readLessWrongInputSchema,
      execute: (input) => readLessWrong(input, context.forumType),
    }),
  };
}

async function searchLessWrong({ query, type }: z.infer<typeof searchLessWrongInputSchema>): Promise<string> {
  const params = new URLSearchParams({
    search: query,
    limit: "10",
    ...(type ? { type } : {}),
  });
  return await fetchPublicMarkdown(`/api/search?${params}`);
}

async function semanticSearchLessWrong({ query, type }: z.infer<typeof semanticSearchLessWrongInputSchema>, context: ResolverContext): Promise<string> {
  if (type === "posts") {
    return await semanticSearchPosts(query, context);
  }
  return await semanticSearchComments(query, context);
}

async function readWithOperation(operation: AgentApiOperation, input: Record<string, unknown>, charBudget: number, forumType: ForumTypeString): Promise<string> {
  const invocation: AgentApiInvocation = {
    context: createAnonymousContext({ forumType }),
    charBudget,
    transport: "onSiteModel",
    signedIn: false,
    agentId: null,
  };
  const outcome = await operation.execute(input, invocation);
  if (outcome.status === "error") {
    throw new Error(outcome.text);
  }
  return outcome.text;
}

/** Pages that the agent API's tools don't cover yet are read through the markdown API. */
async function readLessWrong({ url }: z.infer<typeof readLessWrongInputSchema>, forumType: ForumTypeString): Promise<string> {
  const reference = parseItemReference(url, forumType);
  switch (reference.kind) {
    case "post": {
      const [post, topComments] = await Promise.all([
        readWithOperation(fetchOperation, { items: [url], content: "full" }, READ_CHARS - POST_TOP_COMMENTS_CHARS, forumType),
        readWithOperation(getCommentsOperation, { post: url, sort: "top", limit: POST_TOP_COMMENTS, content: "excerpt" }, POST_TOP_COMMENTS_CHARS, forumType),
      ]);
      return `${post}\n\n${topComments}`;
    }
    case "comment":
    case "postOrComment":
      return await readWithOperation(fetchOperation, { items: [url], content: "full" }, READ_CHARS, forumType);
    case "user":
      return await readWithOperation(getUserOperation, { user: url }, READ_CHARS, forumType);
    case "tag":
      return await readWithOperation(getTagOperation, { tag: url }, READ_CHARS, forumType);
    case "invalid": {
      const markdownPath = getPublicMarkdownPath(url, forumType);
      if (!markdownPath) {
        throw new Error(`There is no Markdown version of ${url}`);
      }
      return await fetchPublicMarkdown(markdownPath);
    }
  }
}

async function semanticSearchPosts(query: string, context: ResolverContext): Promise<string> {
  const { embeddings } = await getPostSearchEmbeddings(query);
  const postIds = await context.repos.postEmbeddings.getNearestPostIdsWeightedByQuality(embeddings, SEMANTIC_SEARCH_RESULT_LIMIT);
  const posts = filterNonnull(await Promise.all(postIds.map((postId) => context.loaders.Posts.load(postId))));
  const visiblePosts = await asyncFilter(posts, (post) => postIsPubliclyVisible(post, context));
  if (!visiblePosts.length) {
    return "No results.";
  }

  const lines = await Promise.all(visiblePosts.map(async (post) => {
    const author = await context.loaders.Users.load(post.userId);
    return `- [${post.title}](/posts/${post._id}/${post.slug}) by ${userGetDisplayName(author, context.forumType)}, ${post.postedAt.toISOString().slice(0, 10)}, ${post.baseScore} karma`;
  }));
  return lines.join("\n");
}

async function semanticSearchComments(query: string, context: ResolverContext): Promise<string> {
  const { embeddings } = await getCommentSearchEmbeddings(query, "query");
  const comments = await context.repos.commentEmbeddings.searchCommentsByEmbedding(embeddings, { scoreBias: 0 });
  const visibleComments = (await asyncFilter(comments, (comment) => commentIsPubliclyVisible(comment, context)))
    .slice(0, SEMANTIC_SEARCH_RESULT_LIMIT);
  if (!visibleComments.length) {
    return "No results.";
  }

  const lines = await Promise.all(visibleComments.map(async (comment) => {
    const [author, post] = await Promise.all([
      context.loaders.Users.load(comment.userId),
      comment.postId ? context.loaders.Posts.load(comment.postId) : null,
    ]);
    const snippet = htmlToTextDefault(comment.contents?.html ?? "").slice(0, COMMENT_SNIPPET_CHARACTERS);
    return `- [Comment by ${userGetDisplayName(author, context.forumType)} on "${post?.title}"](/posts/${comment.postId}/${post?.slug}/comment/${comment._id}), ${comment.baseScore} karma: ${snippet}`;
  }));
  return lines.join("\n");
}
