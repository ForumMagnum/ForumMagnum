import { getMarkdownPurpose } from "@/server/markdownApi/apiUtil";
import { markdownClasses, markdownResponse } from "@/server/markdownApi/markdownResponse";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { viewerComment } from "@/server/reading/viewerComments";
import { NextRequest } from "next/server";
import { parseDocumentUrl } from "@/lib/routeChecks/documentUrl";
import { MarkdownCommentsList } from "@/server/markdownComponents/MarkdownCommentsList";

export async function renderCommentMarkdown(req: NextRequest, idOrSlug: string, pathCommentId?: string) {
  if (!idOrSlug) return new Response("No post ID or slug provided", { status: 400 });
  const path = pathCommentId ? `/comments/${pathCommentId}` : "";
  const parsed = parseDocumentUrl(`/api/post/${idOrSlug}${path}${req.nextUrl.search}`);
  if (!parsed?.commentId) return new Response("Invalid comment ID", {status: 400});
  const purpose = getMarkdownPurpose(req);
  const resolverContext = await getContextFromReqAndRes({ req });
  const result = await viewerComment(idOrSlug, parsed.commentId, purpose, resolverContext);
  if (!result) return new Response("Comment not found for this post", {status: 404});
  const {post, comment} = result;

  return await markdownResponse(
    <div>
      <div className={markdownClasses.title}>{post.draft && "[Draft] "}Comment on {post.title}</div>
      {purpose === "agent" && <div>
        Full comments page:{" "}
        <a href={`/api/post/${post._id}/comments`}>{`/api/post/${post._id}/comments`}</a>
      </div>}
      <MarkdownCommentsList
        comments={[comment]}
        includeReactionUsers={true}
        purpose={purpose}
        post={post}
      />
    </div>,
    resolverContext.forumType,
    { purpose },
  );
}
