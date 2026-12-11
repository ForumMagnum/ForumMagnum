import { z } from "zod";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl, postGetCommentCount, postGetKarma } from "@/lib/collections/posts/helpers";
import { commentGetAbsolutePageUrlFromIds, commentGetKarma } from "@/lib/collections/comments/helpers";
import { userGetProfileUrlFromSlug } from "@/lib/collections/users/helpers";
import { makeAbsolute } from "@/lib/vulcan-lib/utils";
import { runQuery } from "@/server/vulcan-lib/query";
import { defineAgentApiOperation } from "./operation";
import { parseItemReference } from "./itemReferences";
import { formatDate, joinMetadata, renderContentSlice, renderExcerpt, sliceMarkdown, type ContentSlice } from "./rendering";

const MAX_LISTED = 50;
const COMMENT_EXCERPT_CHARS = 300;
const MAX_NAME_MATCHES = 5;

const AgentApiUserQuery = gql(`
  query AgentApiUser($selector: UserSelector) {
    users(selector: $selector, limit: 1) {
      results {
        _id
        slug
        displayName
        deleted
        bio
        karma
        afKarma
        postCount
        commentCount
        createdAt
      }
    }
  }
`);

const AgentApiUserPostsQuery = gql(`
  query AgentApiUserPosts($userId: String!, $sortedBy: String, $limit: Int) {
    posts(selector: { userPosts: { userId: $userId, sortedBy: $sortedBy, excludeEvents: true } }, limit: $limit) {
      results {
        _id
        slug
        title
        postedAt
        baseScore
        afBaseScore
        commentCount
        afCommentCount
        isEvent
        groupId
      }
    }
  }
`);

const AgentApiUserRecentCommentsQuery = gql(`
  query AgentApiUserRecentComments($userId: String!, $limit: Int) {
    comments(selector: { profileComments: { userId: $userId, sortBy: "new" } }, limit: $limit) {
      results {
        _id
        postedAt
        baseScore
        afBaseScore
        retracted
        post { _id slug title isEvent groupId }
        contents { markdown }
      }
    }
  }
`);

const inputSchema = z.object({
  user: z.string().describe("The user, as a profile URL, slug, user ID or exact display name"),
  top_posts: z.number().int().min(0).max(MAX_LISTED).default(10).describe("How many of their top posts by karma to list"),
  recent_posts: z.number().int().min(0).max(MAX_LISTED).default(5).describe("How many of their most recent posts to list"),
  recent_comments: z.number().int().min(0).max(MAX_LISTED).default(5).describe("How many of their most recent comments to list, with excerpts"),
});

type GetUserInput = z.infer<typeof inputSchema>;

interface UserPostSummary {
  id: string
  title: string
  url: string
  postedAt: string
  karma: number
  commentCount: number
}

interface UserCommentSummary {
  id: string
  url: string
  post: { title: string, url: string }
  postedAt: string
  karma: number
  excerpt: ContentSlice
}

type GetUserResult =
  | { status: "unavailable", input: string, reason: string }
  | {
    status: "ok"
    id: string
    name: string
    slug: string
    url: string
    karma: number
    alignmentForumKarma: number
    postCount: number
    commentCount: number
    memberSince: string
    bio: ContentSlice | null
    topPosts: UserPostSummary[]
    recentPosts: UserPostSummary[]
    recentComments: UserCommentSummary[]
    otherMatches: Array<{ name: string, url: string }>
  };

async function findUserBySelector(selector: UserSelector, context: ResolverContext) {
  const { data } = await runQuery(AgentApiUserQuery, { selector }, context);
  const user = data?.users?.results?.[0];
  return user && !user.deleted ? user : null;
}

async function findUsersByDisplayName(displayName: string, context: ResolverContext): Promise<DbUser[]> {
  return await context.Users.find(
    { displayName, deleted: false },
    { sort: { karma: -1 }, limit: MAX_NAME_MATCHES },
  ).fetch();
}

async function resolveUser(rawInput: string, context: ResolverContext) {
  const reference = parseItemReference(rawInput, context.forumType);
  if (reference.kind === "user") {
    return { user: await findUserBySelector({ usersProfile: { slug: reference.slug } }, context), otherMatches: [] };
  }
  if (reference.kind !== "postOrComment") {
    return { user: null, otherMatches: [] };
  }
  const input = reference.idOrSlug;
  const bySlugOrId = await findUserBySelector({ usersProfile: { slug: input } }, context)
    ?? await findUserBySelector({ usersProfile: { userId: input } }, context);
  if (bySlugOrId) {
    return { user: bySlugOrId, otherMatches: [] };
  }
  const [bestMatch, ...otherMatches] = await findUsersByDisplayName(input, context);
  if (!bestMatch) {
    return { user: null, otherMatches: [] };
  }
  return { user: await findUserBySelector({ usersProfile: { userId: bestMatch._id } }, context), otherMatches };
}

async function listUserPosts(userId: string, sortedBy: "top" | "new", limit: number, context: ResolverContext): Promise<UserPostSummary[]> {
  if (limit === 0) return [];
  const { forumType } = context;
  const { data } = await runQuery(AgentApiUserPostsQuery, { userId, sortedBy, limit }, context);
  return (data?.posts?.results ?? []).map((post): UserPostSummary => ({
    id: post._id,
    title: post.title,
    url: postGetAbsolutePageUrl(post, forumType),
    postedAt: formatDate(post.postedAt),
    karma: postGetKarma(post, forumType),
    commentCount: postGetCommentCount(post, forumType),
  }));
}

async function listUserComments(userId: string, limit: number, context: ResolverContext): Promise<UserCommentSummary[]> {
  if (limit === 0) return [];
  const { forumType } = context;
  const { data } = await runQuery(AgentApiUserRecentCommentsQuery, { userId, limit }, context);
  return (data?.comments?.results ?? []).flatMap((comment): UserCommentSummary[] => {
    const { post } = comment;
    if (!post || comment.retracted) return [];
    return [{
      id: comment._id,
      url: commentGetAbsolutePageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: comment._id }, forumType),
      post: { title: post.title, url: postGetAbsolutePageUrl(post, forumType) },
      postedAt: formatDate(comment.postedAt),
      karma: commentGetKarma(comment, forumType),
      excerpt: sliceMarkdown(comment.contents?.markdown ?? "", forumType, { mode: "excerpt", excerptChars: COMMENT_EXCERPT_CHARS, maxChars: null, offset: 0 }),
    }];
  });
}

async function getUser(input: GetUserInput, context: ResolverContext): Promise<GetUserResult> {
  const { forumType } = context;
  const { user, otherMatches } = await resolveUser(input.user, context);
  if (!user) {
    return { status: "unavailable", input: input.user, reason: "No user found with that profile URL, slug, ID or display name." };
  }
  const [topPosts, recentPosts, recentComments] = await Promise.all([
    listUserPosts(user._id, "top", input.top_posts, context),
    listUserPosts(user._id, "new", input.recent_posts, context),
    listUserComments(user._id, input.recent_comments, context),
  ]);
  const bio = user.bio?.trim();

  return {
    status: "ok",
    id: user._id,
    name: user.displayName,
    slug: user.slug,
    url: makeAbsolute(userGetProfileUrlFromSlug(user.slug), forumType),
    karma: user.karma,
    alignmentForumKarma: user.afKarma,
    postCount: user.postCount,
    commentCount: user.commentCount,
    memberSince: formatDate(user.createdAt),
    bio: bio ? sliceMarkdown(bio, forumType, { mode: "full", excerptChars: 0, maxChars: null, offset: 0 }) : null,
    topPosts,
    recentPosts,
    recentComments,
    otherMatches: otherMatches.map(match => ({
      name: match.displayName,
      url: makeAbsolute(userGetProfileUrlFromSlug(match.slug), forumType),
    })),
  };
}

function renderPostList(posts: UserPostSummary[]): string {
  return posts.map(post => `- ${joinMetadata([
    `[${post.title}](${post.url})`,
    post.postedAt,
    `${post.karma} karma`,
    `${post.commentCount} comments`,
    `id ${post.id}`,
  ])}`).join("\n");
}

function indentExcerpt(text: string): string {
  return text.split("\n").map(line => line ? `  ${line}` : line).join("\n");
}

function renderGetUser(result: GetUserResult): string {
  if (result.status === "unavailable") {
    return `## ${result.input}\nUnavailable: ${result.reason}`;
  }
  const recentComments = result.recentComments.map(comment => [
    `- ${joinMetadata([`On [${comment.post.title}](${comment.post.url})`, comment.postedAt, `${comment.karma} karma`, `id ${comment.id}`, comment.url])}`,
    indentExcerpt(renderExcerpt(comment.excerpt)),
  ].join("\n"));
  const otherMatches = result.otherMatches.map(match => `- [${match.name}](${match.url})`);
  return [
    `## User: ${result.name}`,
    result.url,
    joinMetadata([
      `id ${result.id}`,
      `slug ${result.slug}`,
      `${result.karma} karma`,
      result.alignmentForumKarma > 0 && `${result.alignmentForumKarma} Alignment Forum karma`,
      `${result.postCount} posts`,
      `${result.commentCount} comments`,
      `member since ${result.memberSince}`,
    ]),
    result.bio && `### Bio\n${renderContentSlice(result.bio)}`,
    result.topPosts.length > 0 && `### Top posts\n${renderPostList(result.topPosts)}`,
    result.recentPosts.length > 0 && `### Recent posts\n${renderPostList(result.recentPosts)}`,
    recentComments.length > 0 && `### Recent comments\n${recentComments.join("\n")}`,
    otherMatches.length > 0 && `### Other users with this display name\n${otherMatches.join("\n")}`,
  ].filter(Boolean).join("\n");
}

export const getUserOperation = defineAgentApiOperation({
  name: "get_user",
  title: "Get a LessWrong user",
  description: "Gets a LessWrong user's profile: karma, post and comment counts, bio, top and recent posts, and recent comments. Each result includes its LessWrong link.",
  inputSchema,
  countItems: () => 1,
  run: (input, { context }) => getUser(input, context),
  isUnavailable: (result) => result.status === "unavailable",
  render: renderGetUser,
});
