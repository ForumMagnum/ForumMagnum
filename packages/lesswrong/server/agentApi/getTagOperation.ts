import { z } from "zod";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl, postGetCommentCount, postGetKarma } from "@/lib/collections/posts/helpers";
import { tagGetDiscussionUrl, tagGetUrl } from "@/lib/collections/tags/helpers";
import { makeAbsolute } from "@/lib/vulcan-lib/utils";
import { runQuery } from "@/server/vulcan-lib/query";
import { defineAgentApiOperation } from "./operation";
import { parseItemReference } from "./itemReferences";
import {
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  renderContentSlice,
  sliceMarkdown,
  type ContentSlice,
} from "./rendering";

const MAX_TOP_POSTS = 50;

const AgentApiTagQuery = gql(`
  query AgentApiTag($selector: TagSelector) {
    tags(selector: $selector, limit: 1) {
      results {
        _id
        name
        slug
        subtitle
        wikiOnly
        postCount
        parentTag { name slug }
        subTags { name slug }
        description { markdown }
      }
    }
  }
`);

const AgentApiTagPostsQuery = gql(`
  query AgentApiTagPosts($selector: PostSelector, $limit: Int) {
    posts(selector: $selector, limit: $limit) {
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
        user { displayName }
      }
    }
  }
`);

const inputSchema = z.object({
  tag: z.string().describe("The tag or wiki page, as a URL, slug, tag ID or exact name"),
  top_posts: z.number().int().min(0).max(MAX_TOP_POSTS).default(10).describe("How many of its most relevant posts to list"),
  offset: z.number().int().min(0).default(0).describe("Character offset into the wiki text, to continue a long page"),
});

type GetTagInput = z.infer<typeof inputSchema>;

interface TagPostSummary {
  id: string
  title: string
  url: string
  author: string
  postedAt: string
  karma: number
  commentCount: number
}

type GetTagResult =
  | { status: "unavailable", input: string, reason: string }
  | {
    status: "ok"
    id: string
    name: string
    subtitle: string | null
    url: string
    discussionUrl: string
    wikiOnly: boolean
    postCount: number
    parentTag: { name: string, url: string } | null
    subTags: Array<{ name: string, url: string }>
    description: ContentSlice | null
    topPosts: TagPostSummary[]
  };

async function findTagBySelector(selector: TagSelector, context: ResolverContext) {
  const { data } = await runQuery(AgentApiTagQuery, { selector }, context);
  return data?.tags?.results?.[0] ?? null;
}

async function resolveTag(rawInput: string, context: ResolverContext) {
  const reference = parseItemReference(rawInput, context.forumType);
  if (reference.kind === "tag") {
    return await findTagBySelector({ tagBySlug: { slug: reference.slug } }, context);
  }
  if (reference.kind !== "postOrComment") {
    return null;
  }
  const input = reference.idOrSlug;
  const bySlugOrId = await findTagBySelector({ tagBySlug: { slug: input } }, context)
    ?? await findTagBySelector({ tagsByTagIds: { tagIds: [input] } }, context);
  if (bySlugOrId) {
    return bySlugOrId;
  }
  const byName = await context.Tags.findOne({ name: input, deleted: false });
  return byName ? await findTagBySelector({ tagBySlug: { slug: byName.slug } }, context) : null;
}

function tagLink(tag: { name: string, slug: string }, context: ResolverContext) {
  return { name: tag.name, url: makeAbsolute(tagGetUrl(tag), context.forumType) };
}

async function getTag(input: GetTagInput, context: ResolverContext, charBudget: number | null): Promise<GetTagResult> {
  const { forumType } = context;
  const tag = await resolveTag(input.tag, context);
  if (!tag) {
    return { status: "unavailable", input: input.tag, reason: "No tag or wiki page found with that URL, slug, ID or name." };
  }
  const postsSelector: PostSelector = {
    tagRelevance: {
      tagId: tag._id,
      filterSettings: { tags: [{ tagId: tag._id, tagName: tag.name, filterMode: "Required" }] },
    },
  };
  const { data } = input.top_posts > 0 && !tag.wikiOnly
    ? await runQuery(AgentApiTagPostsQuery, { selector: postsSelector, limit: input.top_posts }, context)
    : { data: null };
  const topPosts = (data?.posts?.results ?? []).map((post): TagPostSummary => ({
    id: post._id,
    title: post.title,
    url: postGetAbsolutePageUrl(post, forumType),
    author: displayNameOrAnonymous(post.user),
    postedAt: formatDate(post.postedAt),
    karma: postGetKarma(post, forumType),
    commentCount: postGetCommentCount(post, forumType),
  }));
  const description = tag.description?.markdown?.trim();

  return {
    status: "ok",
    id: tag._id,
    name: tag.name,
    subtitle: tag.subtitle ?? null,
    url: makeAbsolute(tagGetUrl(tag), forumType),
    discussionUrl: makeAbsolute(tagGetDiscussionUrl(tag), forumType),
    wikiOnly: tag.wikiOnly,
    postCount: tag.postCount,
    parentTag: tag.parentTag ? tagLink(tag.parentTag, context) : null,
    subTags: tag.subTags.map(subTag => tagLink(subTag, context)),
    description: description
      ? sliceMarkdown(description, forumType, { mode: "full", excerptChars: 0, maxChars: charBudget, offset: input.offset })
      : null,
    topPosts,
  };
}

function renderGetTag(result: GetTagResult): string {
  if (result.status === "unavailable") {
    return `## ${result.input}\nUnavailable: ${result.reason}`;
  }
  const topPosts = result.topPosts.map(post => `- ${joinMetadata([
    `[${post.title}](${post.url})`,
    `by ${post.author}`,
    post.postedAt,
    `${post.karma} karma`,
    `${post.commentCount} comments`,
    `id ${post.id}`,
  ])}`);
  return [
    `## Tag: ${result.name}`,
    result.subtitle,
    result.url,
    `Discussion: ${result.discussionUrl}`,
    joinMetadata([
      `id ${result.id}`,
      `${result.postCount} posts`,
      result.parentTag && `parent tag [${result.parentTag.name}](${result.parentTag.url})`,
    ]),
    result.subTags.length > 0 && `Subtags: ${result.subTags.map(subTag => `[${subTag.name}](${subTag.url})`).join(", ")}`,
    result.description ? `### Wiki text\n${renderContentSlice(result.description)}` : "This tag has no wiki text.",
    topPosts.length > 0 && `### Most relevant posts\n${topPosts.join("\n")}`,
  ].filter(Boolean).join("\n");
}

export const getTagOperation = defineAgentApiOperation({
  name: "get_tag",
  title: "Get a LessWrong tag or wiki page",
  description: "Gets a LessWrong tag or wiki page: its wiki text as markdown, parent and subtags, and its most relevant posts. Each result includes its LessWrong link.",
  inputSchema,
  countItems: () => 1,
  run: (input, { context, charBudget }) => getTag(input, context, charBudget),
  isUnavailable: (result) => result.status === "unavailable",
  render: renderGetTag,
});
