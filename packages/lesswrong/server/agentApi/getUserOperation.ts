import { z } from "zod";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl, postGetCommentCount, postGetKarma } from "@/lib/collections/posts/helpers";
import { commentGetAbsolutePageUrlFromIds, commentGetKarma } from "@/lib/collections/comments/helpers";
import { userGetProfileUrlFromSlug } from "@/lib/collections/users/helpers";
import { makeAbsolute } from "@/lib/vulcan-lib/utils";
import { runQuery } from "@/server/vulcan-lib/query";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { asyncFilter } from "@/lib/utils/asyncUtils";
import { defineAgentApiOperation, type OperationResult, type OperationRunContext } from "./operation";
import { commentIsReadable, filterReadablePosts, parseItemReference } from "./itemReferences";
import {
  formatDate,
  joinMetadata,
  longTextBudget,
  remainingBudget,
  renderExcerpt,
  renderListSections,
  renderUnavailable,
  sliceMarkdown,
} from "./rendering";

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
        postId
        deleted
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

type UserPost = NonNullable<AgentApiUserPostsQuery["posts"]>["results"][number];
type UserComment = NonNullable<AgentApiUserRecentCommentsQuery["comments"]>["results"][number];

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

async function listUserPosts(userId: string, sortedBy: "top" | "new", limit: number, context: ResolverContext): Promise<UserPost[]> {
  if (limit === 0) return [];
  const { data } = await runQuery(AgentApiUserPostsQuery, { userId, sortedBy, limit }, context);
  return await filterReadablePosts(data?.posts?.results ?? [], context);
}

async function listUserComments(userId: string, limit: number, context: ResolverContext): Promise<UserComment[]> {
  if (limit === 0) return [];
  const { data } = await runQuery(AgentApiUserRecentCommentsQuery, { userId, limit }, context);
  return await asyncFilter(data?.comments?.results ?? [], comment => commentIsReadable(comment, context));
}

function renderPostEntry(post: UserPost, forumType: ForumTypeString): string {
  return `- ${joinMetadata([
    `[${post.title}](${postGetAbsolutePageUrl(post, forumType)})`,
    formatDate(post.postedAt),
    `${postGetKarma(post, forumType)} karma`,
    `${postGetCommentCount(post, forumType)} comments`,
    `id ${post._id}`,
  ])}`;
}

function indentExcerpt(text: string): string {
  return text.split("\n").map(line => line ? `  ${line}` : line).join("\n");
}

function renderCommentEntry(comment: UserComment, forumType: ForumTypeString): string {
  const { post } = comment;
  if (!post) {
    throw new Error(`Comment ${comment._id} passed the post check but has no post`);
  }
  const excerpt = sliceMarkdown(comment.contents?.markdown ?? "", forumType, { mode: "excerpt", excerptChars: COMMENT_EXCERPT_CHARS, maxChars: null, offset: 0 });
  const header = joinMetadata([
    `On [${post.title}](${postGetAbsolutePageUrl(post, forumType)})`,
    formatDate(comment.postedAt),
    `${commentGetKarma(comment, forumType)} karma`,
    `id ${comment._id}`,
    commentGetAbsolutePageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: comment._id }, forumType),
  ]);
  return `- ${header}\n${indentExcerpt(renderExcerpt(excerpt))}`;
}

function renderBio(rawBio: string | null | undefined, charBudget: number | null, forumType: ForumTypeString): string | null {
  const trimmed = rawBio?.trim();
  if (!trimmed) {
    return null;
  }
  const bio = sliceMarkdown(trimmed, forumType, { mode: "full", excerptChars: 0, maxChars: longTextBudget(charBudget), offset: 0 });
  const cutShort = bio.end < bio.total ? `\n\n[First ${bio.end} of ${bio.total} characters of the bio.]` : "";
  return `### Bio\n${bio.markdown}${cutShort}`;
}

async function getUser(input: GetUserInput, { context, charBudget }: OperationRunContext): Promise<OperationResult> {
  const { forumType } = context;
  const { user, otherMatches } = await resolveUser(input.user, context);
  if (!user) {
    return { status: "unavailable", text: renderUnavailable(input.user, "No user found with that profile URL, slug, ID or display name.") };
  }
  const [topPosts, recentPosts, recentComments] = await Promise.all([
    listUserPosts(user._id, "top", input.top_posts, context),
    listUserPosts(user._id, "new", input.recent_posts, context),
    listUserComments(user._id, input.recent_comments, context),
  ]);

  const profile = [
    `## User: ${user.displayName}`,
    makeAbsolute(userGetProfileUrlFromSlug(user.slug), forumType),
    joinMetadata([
      `id ${user._id}`,
      `slug ${user.slug}`,
      `${user.karma} karma`,
      user.afKarma > 0 && `${user.afKarma} Alignment Forum karma`,
      `${user.postCount} posts`,
      `${user.commentCount} comments`,
      `member since ${formatDate(user.createdAt)}`,
    ]),
    renderBio(user.bio, charBudget, forumType),
  ].filter(Boolean).join("\n");
  const lists = renderListSections([
    { title: "Top posts", entries: topPosts.map(post => renderPostEntry(post, forumType)) },
    { title: "Recent posts", entries: recentPosts.map(post => renderPostEntry(post, forumType)) },
    { title: "Recent comments", entries: recentComments.map(comment => renderCommentEntry(comment, forumType)) },
    {
      title: "Other users with this display name",
      entries: otherMatches.map(match => `- [${match.displayName}](${makeAbsolute(userGetProfileUrlFromSlug(match.slug), forumType)})`),
    },
  ], remainingBudget(charBudget, profile.length));
  return { status: "ok", text: [profile, ...lists].join("\n") };
}

export const getUserOperation = defineAgentApiOperation({
  name: "get_user",
  title: "Get a LessWrong user",
  description: "Gets a LessWrong user's profile: karma, post and comment counts, bio, top and recent posts, and recent comments. Each result includes its LessWrong link.",
  inputSchema,
  run: getUser,
});
