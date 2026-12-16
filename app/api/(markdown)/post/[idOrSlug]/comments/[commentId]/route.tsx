import { NextRequest } from "next/server";
import { renderCommentMarkdown } from "../../../commentMarkdownUtils";

export async function GET(req: NextRequest, {
  params,
}: {
  params: Promise<{ idOrSlug: string, commentId: string }>
}) {
  const { idOrSlug, commentId } = await params;
  if (!commentId) return new Response("No comment ID provided", { status: 400 });

  return renderCommentMarkdown(req, idOrSlug, commentId);
}
