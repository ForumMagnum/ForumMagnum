import { randomUUID } from "node:crypto";
import { MAX_BATCH_SIZE, readRequestBody } from "@modelcontextprotocol/sdk/server/requestBody.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { agentNameSchema } from "@/lib/researchApi";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { validateAccessToken, OAuthError, mcpScope } from "@/server/oauth/oauthProvider";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { getForumTypeForRequest, getForumTypeFromRequestData } from "@/server/utils/requestUtil";
import { createMcpServer, isEditorTool } from "./mcpServer";
import { isResearchTool, type McpRequest } from "./researchTools";

const rpc = z.object({method: z.string(), params: z.object({name: z.string().optional()}).optional()});

function challenge(req: NextRequest, error: "unauthorized" | "invalid_token" | "insufficient_scope") {
  const siteUrl = getSiteUrlFromReq(req);
  const metadata = `${siteUrl}/.well-known/oauth-protected-resource/api/mcp`;
  const code = error === "unauthorized" ? "" : `error="${error}", `;
  return Response.json({error}, {
    status: error === "insufficient_scope" ? 403 : 401,
    headers: {"WWW-Authenticate": `Bearer ${code}resource_metadata="${metadata}", scope="${mcpScope}"`},
  });
}

async function authenticate(req: NextRequest): Promise<(AuthInfo & {userId: string}) | undefined | Response> {
  const authorization = req.headers.get("authorization");
  if (authorization === null) return;
  const token = /^Bearer ([^\s,]+)$/i.exec(authorization)?.[1];
  if (!token) return challenge(req, "invalid_token");

  try {
    const {userId, clientId, scope, resource} = await validateAccessToken(token);
    if (resource && resource !== `${getSiteUrlFromReq(req)}/api/mcp`) return challenge(req, "invalid_token");
    return {token, userId, clientId, scopes: scope.split(" ").filter(Boolean)};
  } catch (error) {
    if (error instanceof OAuthError) return challenge(req, "invalid_token");
    throw error;
  }
}

async function dispatch(req: NextRequest, requestId: string) {
  const labels = req.nextUrl.searchParams.getAll("agent");
  const agent = labels.length === 1 ? agentNameSchema.safeParse(labels[0]).data : undefined;
  if (!agent) {
    serverCaptureEvent("mcpStage", {requestId, stage: "request", outcome: "invalid_agent"});
    return Response.json({error: "Supply one caller name, for example /api/mcp?agent=atlas-review"}, {status: 400});
  }
  const authInfo = await authenticate(req);
  if (authInfo instanceof Response) {
    serverCaptureEvent("mcpStage", {requestId, agent, stage: "request", outcome: "invalid_token"});
    return authInfo;
  }

  const body = await readRequestBody(req);
  if (body.tooLarge) return Response.json({error: "Request too large"}, {status: 413});
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(body.text);
  } catch {
    return Response.json({jsonrpc: "2.0", id: null, error: {code: -32700, message: "Invalid JSON"}}, {status: 400});
  }
  const messages = Array.isArray(parsedBody) ? parsedBody : [parsedBody];
  if (messages.length > MAX_BATCH_SIZE) {
    return Response.json({error: "Too many RPC messages"}, {status: 400});
  }
  const methods = messages.map(message => rpc.safeParse(message).data);
  const tools = methods.flatMap(method => method?.method === "tools/call" && method.params?.name ? [method.params.name] : []);
  const research = tools.some(isResearchTool);
  const forumType = research ? getForumTypeFromRequestData(req.headers, undefined) : getForumTypeForRequest(req);
  const caller = {requestId, agent, forumType, userId: authInfo?.userId, clientId: authInfo?.clientId};

  // A tool handler can only return an MCP result. Clients need an HTTP challenge before dispatch.
  if (tools.some(isEditorTool) && !authInfo?.scopes.includes(mcpScope)) {
    const outcome = authInfo ? "insufficient_scope" : "unauthorized";
    serverCaptureEvent("mcpStage", {...caller, stage: "editor", outcome});
    return challenge(req, outcome);
  }
  if (research && (messages.length !== 1 || Buffer.byteLength(body.text) > 256 * 1024)) {
    serverCaptureEvent("mcpStage", {...caller, stage: "research", outcome: "invalid_batch"});
    return Response.json({error: "Send one research tool call up to 256 KiB. Batch work in items."}, {status: 400});
  }

  const attempt = req.headers.get("X-Retry-Attempt");
  const request: McpRequest = {
    ...caller, signal: req.signal, runId: req.headers.get("X-Run-Id") ?? undefined,
    retryAttempt: attempt && /^[1-9]\d{0,5}$/.test(attempt) ? Number(attempt) : undefined,
  };
  const server = createMcpServer(request);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  const response = await transport.handleRequest(req, {parsedBody, authInfo});
  const stage = methods[0]?.method;
  if (stage === "initialize" || stage === "tools/list") {
    serverCaptureEvent("mcpStage", {...caller, stage, outcome: response.ok ? "ok" : "invalid_request"});
  }
  return response;
}

export async function POST(req: NextRequest) {
  const requestId = randomUUID();
  const response = await dispatch(req, requestId);
  response.headers.set("X-Request-Id", requestId);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function methodNotAllowed() {
  return new Response(null, {status: 405, headers: {Allow: "POST"}});
}

export { methodNotAllowed as GET, methodNotAllowed as DELETE };
