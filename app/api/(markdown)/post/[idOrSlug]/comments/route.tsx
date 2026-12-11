import { NextRequest } from "next/server";
import { getCommentsOperation } from "@/server/agentApi/getCommentsOperation";
import { agentApiMarkdownResponse, inputFromQuery } from "@/server/agentApi/markdownTransport";

export async function GET(req: NextRequest, { params }: { params: Promise<{ idOrSlug: string }> }) {
  const { idOrSlug } = await params;
  const input = inputFromQuery(req, { post: `/api/post/${idOrSlug}`, content: "full" }, ["sort", "limit", "offset", "content"]);
  return await agentApiMarkdownResponse(req, [{ operation: getCommentsOperation, input }]);
}
