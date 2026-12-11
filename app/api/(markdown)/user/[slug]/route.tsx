import { NextRequest } from "next/server";
import { getUserOperation } from "@/server/agentApi/getUserOperation";
import { agentApiMarkdownResponse, inputFromQuery } from "@/server/agentApi/markdownTransport";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const input = inputFromQuery(req, { user: `/api/user/${slug}` }, ["top_posts", "recent_posts", "recent_comments"]);
  return await agentApiMarkdownResponse(req, [{ operation: getUserOperation, input }]);
}
