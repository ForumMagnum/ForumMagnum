import { getMarkdownPurpose, parseBooleanParam } from "@/server/markdownApi/apiUtil";
import { markdownResponse } from "@/server/markdownApi/markdownResponse";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { viewerPost } from "@/server/reading/viewerPosts";
import { viewerPostComments } from "@/server/reading/viewerComments";
import { renderCommentMarkdown } from "./commentMarkdownUtils";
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

interface RenderPostMarkdownOptions {
  resolverContext?: ResolverContext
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
  if (req.nextUrl.searchParams.has("commentId")) return renderCommentMarkdown(req, idOrSlug);
  const compactMode = parseBooleanParam(req.nextUrl.searchParams.get("compact"));
  const purpose = getMarkdownPurpose(req);
  const resolverContext = options?.resolverContext ?? await getContextFromReqAndRes({ req });
  const post = await viewerPost(idOrSlug, options?.sequenceId, purpose === "forCopying", resolverContext);
  if (!post) {
    return new Response("No post found with ID or slug: " + idOrSlug, { status: 404 });
  }
  const topComments = purpose === "agent"
    ? await viewerPostComments(post._id, {topLevelIndex: true, limit: compactMode ? 3 : 5}, resolverContext)
    : [];
  const bodyMarkdown = compactMode ? compactifyPostMarkdown(post.body) : post.body;

  return await markdownResponse(
    <MarkdownPostDetail
      post={post}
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
