import type { NextRequest } from "next/server";
import { fetchOperation } from "@/server/agentApi/fetchOperation";
import { getCommentsOperation } from "@/server/agentApi/getCommentsOperation";
import { agentApiMarkdownResponse, inputFromQuery, type AgentApiCall } from "@/server/agentApi/markdownTransport";

const POST_PAGE_TOP_COMMENTS = 20;

function fetchCall(req: NextRequest, reference: string): AgentApiCall {
  return { operation: fetchOperation, input: inputFromQuery(req, { items: [reference], content: "full" }, ["content", "max_chars", "offset"]) };
}

/** `reference` is the markdown API path naming the comment. */
export async function commentMarkdownResponse(req: NextRequest, reference: string): Promise<Response> {
  return await agentApiMarkdownResponse(req, [fetchCall(req, reference)]);
}

/**
 * A post's page, followed by its top comment threads as excerpts. `reference`
 * is the markdown API path naming the post, which also says which sequence it
 * is being read in.
 */
export async function postMarkdownResponse(req: NextRequest, reference: string): Promise<Response> {
  const topComments: AgentApiCall = {
    operation: getCommentsOperation,
    input: { post: reference, sort: "top", limit: POST_PAGE_TOP_COMMENTS, content: "excerpt" },
  };
  return await agentApiMarkdownResponse(req, [fetchCall(req, reference), topComments]);
}
