import type { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { combineUrls, getSiteUrl } from "@/lib/vulcan-lib/utils";
import { getMarkdownPurpose } from "@/server/markdownApi/apiUtil";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import type { AgentApiInvocation, AgentApiOperation, AgentApiOutcome } from "./operation";

const statusCodes: Record<AgentApiOutcome["status"], number> = {
  ok: 200,
  unavailable: 404,
  error: 500,
};

/**
 * The operation's inputs that the request gives as query parameters, which
 * have the inputs' own names, over the route's defaults. The route adds the
 * input that its path names.
 */
export function inputFromQuery(req: NextRequest, operation: AgentApiOperation, defaults: Record<string, unknown>): Record<string, unknown> {
  const { properties = {} } = z.toJSONSchema(operation.inputSchema);
  const fromQuery = Object.entries(properties).flatMap(([name, property]) => {
    const value = req.nextUrl.searchParams.get(name);
    if (value === null) return [];
    const isNumber = typeof property === "object" && (property.type === "integer" || property.type === "number");
    return [[name, isNumber ? Number(value) : value] as const];
  });
  return { ...defaults, ...Object.fromEntries(fromQuery) };
}

function navigationFooter(forumType: ForumTypeString): string {
  const siteUrl = getSiteUrl(forumType);
  return [
    "",
    "### Navigation",
    `- [Front page](${combineUrls(siteUrl, "/api/home")})`,
    `- [Markdown API documentation](${combineUrls(siteUrl, "/api/SKILL.md")})`,
  ].join("\n");
}

function markdownTextResponse(text: string, status: number): Response {
  return new Response(text, { status, headers: { "content-type": "text/markdown; charset=utf-8" } });
}

export interface AgentApiCall {
  operation: AgentApiOperation
  input: Record<string, unknown>
}

async function executeCall({ operation, input }: AgentApiCall, invocation: AgentApiInvocation): Promise<AgentApiOutcome | Response> {
  try {
    return await operation.execute(input, invocation);
  } catch (e) {
    if (e instanceof ZodError) {
      return markdownTextResponse(`Invalid query parameters: ${e.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`).join("; ")}`, 400);
    }
    throw e;
  }
}

/**
 * Serves agent API operations as one markdown page, read as whoever made the
 * request. The first call decides the page's status; the rest are only made
 * if it succeeded. Copy Markdown (`?webLinks=1`) gets the first call alone,
 * without the navigation footer that agents use.
 */
export async function agentApiMarkdownResponse(req: NextRequest, [mainCall, ...extraCalls]: [AgentApiCall, ...AgentApiCall[]]): Promise<Response> {
  const context = await getContextFromReqAndRes({ req });
  const invocation: AgentApiInvocation = {
    context,
    charBudget: null,
    transport: "markdown",
    signedIn: !!context.currentUser,
    agentId: null,
  };
  const outcome = await executeCall(mainCall, invocation);
  if (outcome instanceof Response) {
    return outcome;
  }
  const forAgent = getMarkdownPurpose(req) === "agent";
  if (outcome.status !== "ok" || !forAgent) {
    const footer = forAgent ? navigationFooter(context.forumType) : "";
    return markdownTextResponse(`${outcome.text}\n${footer}`, statusCodes[outcome.status]);
  }
  const extraOutcomes = await Promise.all(extraCalls.map(call => executeCall(call, invocation)));
  const extraTexts = extraOutcomes.map(extra => extra instanceof Response ? "" : extra.text);
  return markdownTextResponse([outcome.text, ...extraTexts, navigationFooter(context.forumType)].join("\n\n"), 200);
}
