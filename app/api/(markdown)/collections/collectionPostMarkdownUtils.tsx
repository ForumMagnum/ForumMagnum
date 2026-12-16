import { viewerCollectionPost, type MarkdownCollectionName } from "@/server/reading/viewerCollections";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { NextRequest } from "next/server";
import { renderPostMarkdownByIdOrSlug } from "../post/postMarkdownUtils";

export async function renderCollectionPostMarkdownBySlug(
  req: NextRequest,
  slug: string,
  name: MarkdownCollectionName
): Promise<Response> {
  if (!slug) {
    return new Response("No slug provided", { status: 400 });
  }

  const resolverContext = await getContextFromReqAndRes({ req });
  const matchedPost = await viewerCollectionPost(name, slug, resolverContext);

  if (!matchedPost) {
    return new Response(`No post found for slug '${slug}' in /${name}`, {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  return await renderPostMarkdownByIdOrSlug(req, matchedPost.postId, {
    resolverContext,
    sequenceId: matchedPost.sequenceId,
    htmlPathOverride: `/${name}/${slug}`,
    markdownPathOverride: `/api/${name}/${slug}`,
  });
}
