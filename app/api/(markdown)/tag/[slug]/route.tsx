import { NextRequest } from "next/server";
import { getTagOperation } from "@/server/agentApi/getTagOperation";
import { agentApiMarkdownResponse, inputFromQuery } from "@/server/agentApi/markdownTransport";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const input = inputFromQuery(req, { tag: `/api/tag/${slug}` }, ["top_posts", "offset"]);
  return await agentApiMarkdownResponse(req, [{ operation: getTagOperation, input }]);
}
