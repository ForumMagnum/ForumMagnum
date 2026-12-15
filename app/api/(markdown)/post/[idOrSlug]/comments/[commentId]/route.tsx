import { NextRequest } from "next/server";
import { commentMarkdownResponse } from "../../../postMarkdownUtils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ idOrSlug: string, commentId: string }> }) {
  const { idOrSlug, commentId } = await params;
  return await commentMarkdownResponse(req, `/api/post/${idOrSlug}/comments/${commentId}`);
}
