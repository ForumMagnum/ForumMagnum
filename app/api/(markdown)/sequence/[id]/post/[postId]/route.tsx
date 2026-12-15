import { NextRequest } from "next/server";
import { postMarkdownResponse } from "../../../../post/postMarkdownUtils";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string, postId: string }> }
) {
  const { id, postId } = await params;
  return await postMarkdownResponse(req, `/api/sequence/${id}/post/${postId}`);
}
