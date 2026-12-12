import { NextRequest } from "next/server";
import { getUserOperation } from "@/server/agentApi/getUserOperation";
import { agentApiMarkdownResponse, inputFromQuery } from "@/server/agentApi/markdownTransport";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const input = { ...inputFromQuery(req, getUserOperation, {}), user: `/api/user/${slug}` };
  return await agentApiMarkdownResponse(req, [{ operation: getUserOperation, input }]);
}
