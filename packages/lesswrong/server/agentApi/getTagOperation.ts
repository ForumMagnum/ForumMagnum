import { z } from "zod";
import { gql } from "@/lib/generated/gql-codegen";
import { postGetAbsolutePageUrl, postGetCommentCount, postGetKarma } from "@/lib/collections/posts/helpers";
import { tagGetDiscussionUrl, tagGetUrl } from "@/lib/collections/tags/helpers";
import { makeAbsolute } from "@/lib/vulcan-lib/utils";
import { runQuery } from "@/server/vulcan-lib/query";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { defineAgentApiOperation, type OperationResult, type OperationRunContext } from "./operation";
import { filterReadablePosts, parseItemReference } from "./itemReferences";
import {
  displayNameOrAnonymous,
  formatDate,
  joinMetadata,
  longTextBudget,
  remainingBudget,
  renderContentSlice,
  renderListSections,
  renderUnavailable,
  sliceMarkdown,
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

type TagResult = NonNullable<AgentApiTagQuery["tags"]>["results"][number];
type TagPost = NonNullable<AgentApiTagPostsQuery["posts"]>["results"][number];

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

async function listTagPosts(tag: TagResult, limit: number, context: ResolverContext): Promise<TagPost[]> {
  if (limit === 0 || tag.wikiOnly) return [];
  const selector: PostSelector = {
    tagRelevance: {
      tagId: tag._id,
      filterSettings: { tags: [{ tagId: tag._id, tagName: tag.name, filterMode: "Required" }] },
    },
  };
  const { data } = await runQuery(AgentApiTagPostsQuery, { selector, limit }, context);
  return await filterReadablePosts(data?.posts?.results ?? [], context);
}

function renderTagLink(tag: { name: string, slug: string }, forumType: ForumTypeString): string {
  return `[${tag.name}](${makeAbsolute(tagGetUrl(tag), forumType)})`;
}

function renderPostEntry(post: TagPost, forumType: ForumTypeString): string {
  return `- ${joinMetadata([
    `[${post.title}](${postGetAbsolutePageUrl(post, forumType)})`,
    `by ${displayNameOrAnonymous(post.user)}`,
    formatDate(post.postedAt),
    `${postGetKarma(post, forumType)} karma`,
    `${postGetCommentCount(post, forumType)} comments`,
    `id ${post._id}`,
  ])}`;
}

function renderWikiText(tag: TagResult, input: GetTagInput, charBudget: number | null, forumType: ForumTypeString): string {
  const description = tag.description?.markdown?.trim();
  if (!description) {
    return "This tag has no wiki text.";
  }
  const wikiText = sliceMarkdown(description, forumType, { mode: "full", excerptChars: 0, maxChars: longTextBudget(charBudget), offset: input.offset });
  return `### Wiki text\n${renderContentSlice(wikiText)}`;
}

async function getTag(input: GetTagInput, { context, charBudget }: OperationRunContext): Promise<OperationResult> {
  const { forumType } = context;
  const tag = await resolveTag(input.tag, context);
  if (!tag) {
    return { status: "unavailable", text: renderUnavailable(input.tag, "No tag or wiki page found with that URL, slug, ID or name.") };
  }
  const topPosts = await listTagPosts(tag, input.top_posts, context);

  const page = [
    `## Tag: ${tag.name}`,
    tag.subtitle,
    makeAbsolute(tagGetUrl(tag), forumType),
    `Discussion: ${makeAbsolute(tagGetDiscussionUrl(tag), forumType)}`,
    joinMetadata([
      `id ${tag._id}`,
      `${tag.postCount} posts`,
      tag.parentTag && `parent tag ${renderTagLink(tag.parentTag, forumType)}`,
    ]),
    tag.subTags.length > 0 && `Subtags: ${tag.subTags.map(subTag => renderTagLink(subTag, forumType)).join(", ")}`,
    renderWikiText(tag, input, charBudget, forumType),
  ].filter(Boolean).join("\n");
  const lists = renderListSections(
    [{ title: "Most relevant posts", entries: topPosts.map(post => renderPostEntry(post, forumType)) }],
    remainingBudget(charBudget, page.length),
  );
  return { status: "ok", text: [page, ...lists].join("\n") };
}

export const getTagOperation = defineAgentApiOperation({
  name: "get_tag",
  title: "Get a LessWrong tag or wiki page",
  description: "Gets a LessWrong tag or wiki page: its wiki text as markdown, parent and subtags, and its most relevant posts. Each result includes its LessWrong link.",
  inputSchema,
  run: getTag,
});
