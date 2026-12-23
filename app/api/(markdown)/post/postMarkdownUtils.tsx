import { findPostByIdOrSlug, getPostAccessDeniedResponse, getMarkdownPurpose, parseBooleanParam } from "@/server/markdownApi/apiUtil";
import { markdownResponse } from "@/server/markdownApi/markdownResponse";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { runQuery } from "@/server/vulcan-lib/query";
import { NextRequest } from "next/server";
import { MarkdownPostDetail } from "@/server/markdownComponents/MarkdownPostDetail";

function compactifyPostMarkdown(markdown: string): string {
  return markdown
    .replaceAll(/<table[\s\S]*?<\/table>/gi, "\n[Table omitted in compact mode]\n")
    .replaceAll(/\$\$[\s\S]*?\$\$/g, "\n[Equation omitted in compact mode]\n")
    .replaceAll(/!\[[^\]]*]\([^)]+\)/g, "[Image omitted in compact mode]")
    .replaceAll(/\n{3,}/g, "\n\n")
    .trim();
}

const PostMarkdownQuery = `
  fragment PostMarkdownComment on Comment {
    _id
    parentCommentId
    postedAt
    baseScore
    voteCount
    votingSystem
    extendedScore
    user { slug displayName }
    contents { agentMarkdown plaintextMainText }
  }

  query PostMarkdownApi($_id: String!, $commentsLimit: Int, $answersLimit: Int, $sequenceId: String, $webLinks: Boolean!, $includeTopComments: Boolean!) {
    post(selector: {_id: $_id}) {
      result {
        _id
        slug
        commentCount
        baseScore
        postedAt
        draft
        curatedDate
        frontpageDate
        postCategory
        url
        isEvent
        location
        startTime
        endTime
        user { slug displayName }
        coauthors { slug displayName }
        tags { _id name slug }
        title
        contents {
          agentMarkdown @skip(if: $webLinks)
          markdown @include(if: $webLinks)
        }
        sequence(sequenceId: $sequenceId) {
          _id
          title
        }
        prevPost(sequenceId: $sequenceId) {
          _id
          slug
          title
        }
        nextPost(sequenceId: $sequenceId) {
          _id
          slug
          title
        }
      }
    }
    answers: comments(selector: { questionAnswers: { postId: $_id } }, limit: $answersLimit) @include(if: $includeTopComments) {
      results { ...PostMarkdownComment }
    }
    comments(selector: { postCommentsTop: { postId: $_id } }, limit: $commentsLimit) @include(if: $includeTopComments) {
      results { ...PostMarkdownComment }
    }
  }
`;

interface RenderPostMarkdownOptions {
  sequenceId?: string
  htmlPathOverride?: string
  markdownPathOverride?: string
  commentsMarkdownPathOverride?: string
}

export async function renderPostMarkdownByIdOrSlug(
  req: NextRequest,
  idOrSlug: string,
  options?: RenderPostMarkdownOptions
): Promise<Response> {
  if (!idOrSlug) {
    return new Response("No ID or slug provided", { status: 400 });
  }
  const compactMode = parseBooleanParam(req.nextUrl.searchParams.get("compact"));
  const purpose = getMarkdownPurpose(req);
  const webLinks = purpose === "forCopying";
  const resolverContext = await getContextFromReqAndRes({ req });
  const rawPost = await findPostByIdOrSlug(idOrSlug, resolverContext);
  if (!rawPost) {
    return new Response("No post found with ID or slug: " + idOrSlug, { status: 404 });
  }
  const accessDeniedResponse = await getPostAccessDeniedResponse(rawPost, resolverContext);
  if (accessDeniedResponse) return accessDeniedResponse;

  const topCommentsCount = compactMode ? 3 : 5;
  const { data } = await runQuery(PostMarkdownQuery, {
    _id: rawPost._id,
    commentsLimit: 50,
    answersLimit: topCommentsCount,
    sequenceId: options?.sequenceId,
    webLinks,
    includeTopComments: purpose === "agent",
  }, resolverContext);
  const post = data?.post?.result;
  const topComments = (data?.comments?.results ?? [])
    .filter((comment: { parentCommentId?: string | null }) => !comment.parentCommentId)
    .slice(0, topCommentsCount);

  if (!post) {
    return new Response("No post found with ID or slug: " + idOrSlug, { status: 404 });
  }

  const rawBodyMarkdown = (webLinks ? post.contents?.markdown : post.contents?.agentMarkdown) ?? "";
  const bodyMarkdown = compactMode
    ? compactifyPostMarkdown(rawBodyMarkdown)
    : rawBodyMarkdown;

  return await markdownResponse(
    <MarkdownPostDetail
      post={post}
      topAnswers={data?.answers?.results ?? []}
      topComments={topComments}
      compactMode={compactMode}
      bodyMarkdown={bodyMarkdown}
      sequence={post.sequence}
      prevPost={post.prevPost}
      nextPost={post.nextPost}
      htmlPathOverride={options?.htmlPathOverride}
      markdownPathOverride={options?.markdownPathOverride}
      commentsMarkdownPathOverride={options?.commentsMarkdownPathOverride}
      purpose={purpose}
    />,
    resolverContext.forumType,
    { purpose },
  );
}
