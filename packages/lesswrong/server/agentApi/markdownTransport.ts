import type { NextRequest } from "next/server";
import { ZodError } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { combineUrls, getSiteUrl } from "@/lib/vulcan-lib/utils";
import { getMarkdownPurpose } from "@/server/markdownApi/apiUtil";
import { getClientIP } from "@/server/utils/getClientIP";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import type { AgentApiInvocation, AgentApiOperation, AgentApiOutcome } from "./operation";

const statusCodes: Record<AgentApiOutcome["status"], number> = {
  ok: 200,
  unavailable: 404,
  rate_limited: 429,
  error: 500,
};

/** Query parameters are the tool's own input names; these are the numeric ones. */
const numericParams = new Set(["offset", "max_chars", "limit", "top_posts", "recent_posts", "recent_comments"]);

/**
 * The tool input given by the request's query parameters, over the route's
 * own defaults. Only parameters the route lists in `allowedParams` are read.
 */
export function inputFromQuery(req: NextRequest, defaults: Record<string, unknown>, allowedParams: string[]): Record<string, unknown> {
  const fromQuery = allowedParams.flatMap(name => {
    const value = req.nextUrl.searchParams.get(name);
    if (value === null) return [];
    return [[name, numericParams.has(name) ? Number(value) : value] as const];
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

function markdownTextResponse(text: string, status: number, headers: Record<string, string> = {}): Response {
  return new Response(text, { status, headers: { "content-type": "text/markdown; charset=utf-8", ...headers } });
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
  const ip = getClientIP(req.headers);
  if (!ip) {
    throw new Error("Markdown API request has no client IP address");
  }
  const invocation: AgentApiInvocation = {
    caller: { kind: "external", userId: context.currentUser?._id ?? null, ip },
    context,
    transport: "markdown",
  };
  const outcome = await executeCall(mainCall, invocation);
  if (outcome instanceof Response) {
    return outcome;
  }
  const forAgent = getMarkdownPurpose(req) === "agent";
  const retryAfter: Record<string, string> = outcome.status === "rate_limited" ? { "Retry-After": `${outcome.retryAfterSeconds}` } : {};
  if (outcome.status !== "ok" || !forAgent) {
    const footer = forAgent ? navigationFooter(context.forumType) : "";
    return markdownTextResponse(`${outcome.text}\n${footer}`, statusCodes[outcome.status], retryAfter);
  }
  const extraOutcomes = await Promise.all(extraCalls.map(call => executeCall(call, invocation)));
  const extraTexts = extraOutcomes.map(extra => extra instanceof Response ? "" : extra.text);
  return markdownTextResponse([outcome.text, ...extraTexts, navigationFooter(context.forumType)].join("\n\n"), 200);
}
