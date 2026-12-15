import { NextRequest } from "next/server";
import { postMarkdownResponse } from "../postMarkdownUtils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ idOrSlug: string }> }) {
  const { idOrSlug } = await params;
  return await postMarkdownResponse(req, `/api/post/${idOrSlug}`);
}
