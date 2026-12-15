import { NextRequest } from "next/server";
import { getCommentsOperation } from "@/server/agentApi/getCommentsOperation";
import { agentApiMarkdownResponse, inputFromQuery } from "@/server/agentApi/markdownTransport";

export async function GET(req: NextRequest, { params }: { params: Promise<{ idOrSlug: string }> }) {
  const { idOrSlug } = await params;
  const input = { ...inputFromQuery(req, getCommentsOperation, { content: "full" }), post: `/api/post/${idOrSlug}` };
  return await agentApiMarkdownResponse(req, [{ operation: getCommentsOperation, input }]);
}
