import { z } from "zod";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl } from "@/lib/collections/posts/helpers";
import { userGetProfileUrlFromSlug } from "@/lib/collections/users/helpers";
import { makeAbsolute } from "@/lib/vulcan-lib/utils";
import { runQuery } from "@/server/vulcan-lib/query";
import { defineAgentApiOperation } from "./operation";
import { parseItemReference } from "./itemReferences";
import { formatDate, joinMetadata, renderContentSlice, sliceMarkdown, type ContentSlice } from "./rendering";

const BIO_MAX_CHARS = 5_000;
const MAX_TOP_POSTS = 50;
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

const AgentApiUserTopPostsQuery = gql(`
  query AgentApiUserTopPosts($userId: String!, $limit: Int) {
    posts(selector: { userPosts: { userId: $userId, sortedBy: "top", excludeEvents: true } }, limit: $limit) {
      results {
        _id
        slug
        title
        postedAt
        baseScore
        commentCount
        isEvent
        groupId
      }
    }
  }
`);

const inputSchema = z.object({
  user: z.string().describe("The user, as a profile URL, slug, user ID or exact display name"),
  top_posts: z.number().int().min(0).max(MAX_TOP_POSTS).default(10).describe("How many of their top posts by karma to list"),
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

export async function resolveUser(rawInput: string, context: ResolverContext) {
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

async function getUser(input: GetUserInput, context: ResolverContext): Promise<GetUserResult> {
  const { forumType } = context;
  const { user, otherMatches } = await resolveUser(input.user, context);
  if (!user) {
    return { status: "unavailable", input: input.user, reason: "No user found with that profile URL, slug, ID or display name." };
  }
  const { data } = input.top_posts > 0
    ? await runQuery(AgentApiUserTopPostsQuery, { userId: user._id, limit: input.top_posts }, context)
    : { data: null };
  const topPosts = (data?.posts?.results ?? []).map((post): UserPostSummary => ({
    id: post._id,
    title: post.title,
    url: postGetAbsolutePageUrl(post, forumType),
    postedAt: formatDate(post.postedAt),
    karma: post.baseScore,
    commentCount: post.commentCount,
  }));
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
    bio: bio ? sliceMarkdown(bio, forumType, { mode: "full", excerptChars: BIO_MAX_CHARS, maxChars: BIO_MAX_CHARS, offset: 0 }) : null,
    topPosts,
    otherMatches: otherMatches.map(match => ({
      name: match.displayName,
      url: makeAbsolute(userGetProfileUrlFromSlug(match.slug), forumType),
    })),
  };
}

function renderGetUser(result: GetUserResult): string {
  if (result.status === "unavailable") {
    return `## ${result.input}\nUnavailable: ${result.reason}`;
  }
  const topPosts = result.topPosts.map(post => `- ${joinMetadata([
    `[${post.title}](${post.url})`,
    post.postedAt,
    `${post.karma} karma`,
    `${post.commentCount} comments`,
    `id ${post.id}`,
  ])}`);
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
    result.bio && `### Bio\n${renderContentSlice(result.bio, `The full bio is at ${result.url}.`)}`,
    topPosts.length > 0 && `### Top posts\n${topPosts.join("\n")}`,
    otherMatches.length > 0 && `### Other users with this display name\n${otherMatches.join("\n")}`,
  ].filter(Boolean).join("\n");
}

export const getUserOperation = defineAgentApiOperation({
  name: "get_user",
  title: "Get a LessWrong user",
  description: "Gets a LessWrong user's profile: karma, post and comment counts, bio and top posts by karma. Each result includes its LessWrong link.",
  inputSchema,
  countItems: () => 1,
  run: (input, { context }) => getUser(input, context),
  render: renderGetUser,
});
