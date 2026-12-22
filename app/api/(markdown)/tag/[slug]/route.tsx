import { gql } from "@/lib/generated/gql-codegen";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { markdownClasses, markdownResponse, renderReactToMarkdown } from "@/server/markdownApi/markdownResponse";
import { MarkdownPostsList } from "@/server/markdownComponents/MarkdownPostsList";
import { runQuery } from "@/server/vulcan-lib/query";
import { MarkdownNode } from "@/server/markdownComponents/MarkdownNode";
import { NextRequest } from "next/server";
import { getPostsListLimit } from "../../postsListUtils";

const TAG_QUERY = gql(`
  query MarkdownTagBySlug($slug: String!) {
    tags(selector: { tagBySlug: { slug: $slug } }, limit: 1) {
      results {
        _id
        name
        slug
        subtitle
        wikiOnly
        parentTag {
          _id
          name
          slug
        }
        subTags {
          _id
          name
          slug
        }
        description {
          _id
          agentMarkdown
        }
      }
    }
  }
`);

const TAG_POSTS_QUERY = gql(`
  query MarkdownTagPosts($tagId: String!, $filterSettings: JSON, $limit: Int, $offset: Int) {
    posts(
      selector: { tagRelevance: { tagId: $tagId, filterSettings: $filterSettings } }
      limit: $limit
      offset: $offset
      enableTotal: true
    ) {
      results {
        ...MarkdownPostsList
      }
      totalCount
    }
  }
`);

// The default resolvers refuse larger offsets
const MAX_OFFSET = 2000;

const parsePage = (pageParam: string | null): number => {
  const parsed = Number.parseInt(pageParam ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const resolverContext = await getContextFromReqAndRes({ req });
  const { data } = await runQuery(TAG_QUERY, { slug }, resolverContext);
  const tag = data?.tags?.results?.[0];

  if (!tag) {
    const markdown = await renderReactToMarkdown(
      <div>
        <div className={markdownClasses.title}>Tag Not Found</div>
        <div>No tag found with slug: {slug}</div>
      </div>,
      resolverContext.forumType
    );
    return new Response(markdown, {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const limit = getPostsListLimit(req);
  const offset = parsePage(req.nextUrl.searchParams.get("page")) * limit;
  if (offset > MAX_OFFSET) {
    return new Response(`This page only lists the first ${MAX_OFFSET + limit} posts. To list more, query GraphQL by date range, as described in /api/SKILL.md.`, { status: 400 });
  }
  const { data: postData } = await runQuery(TAG_POSTS_QUERY, {
    tagId: tag._id,
    // The view only sorts by tag relevance. This is what excludes untagged posts.
    filterSettings: { tags: [{ tagId: tag._id, tagName: tag.name, filterMode: "Required" }] },
    limit,
    offset,
  }, resolverContext);
  const taggedPosts = postData?.posts?.results ?? [];
  const totalCount = postData?.posts?.totalCount ?? taggedPosts.length;

  return await markdownResponse(
    <div>
      <div className={markdownClasses.title}>Tag: {tag.name}</div>
      <div>
        Canonical page: <a href={`/w/${tag.slug}`}>{`/w/${tag.slug}`}</a>
      </div>
      <div>
        Discussion page: <a href={`/w/${tag.slug}/discussion`}>{`/w/${tag.slug}/discussion`}</a>
      </div>
      {tag.subtitle ? <div>{tag.subtitle}</div> : null}
      {tag.parentTag ? (
        <div>
          Parent tag: <a href={`/api/tag/${tag.parentTag.slug}`}>{tag.parentTag.name}</a>
        </div>
      ) : null}
      {tag.subTags.length > 0 ? (
        <div>
          Subtags:{" "}
          {tag.subTags.map((subTag, index) => (
            <span key={subTag._id}>
              <a href={`/api/tag/${subTag.slug}`}>{subTag.name}</a>
              {index < tag.subTags.length - 1 ? ", " : ""}
            </span>
          ))}
        </div>
      ) : null}
      <h2>Wiki Content</h2>
      {tag.description?.agentMarkdown ? (
        <MarkdownNode markdown={tag.description.agentMarkdown} />
      ) : (
        <div><em>This tag has no wiki content yet.</em></div>
      )}
      {!tag.wikiOnly ? (
        <>
          <h2>Posts Tagged {tag.name}</h2>
          <div>
            {taggedPosts.length > 0
              ? `Showing posts ${offset + 1} to ${offset + taggedPosts.length} of ${totalCount}, most relevant first.`
              : "No posts to show."}
          </div>
          {totalCount > offset + taggedPosts.length ? (
            <div>
              For more, use <code>?limit=...</code> (max 100) and <code>?page=...</code> (starts at 0).
            </div>
          ) : null}
          <MarkdownPostsList posts={taggedPosts} includeExcerpt={false} />
        </>
      ) : null}
    </div>,
    resolverContext.forumType
  );
}
