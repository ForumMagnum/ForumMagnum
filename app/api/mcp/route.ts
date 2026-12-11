import { getForumTypeForRequest } from "@/server/utils/requestUtil";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import { z } from "zod";
import { createMcpServer, toolRequiresSignIn } from "./mcpServer";
import { validateAccessToken, OAuthError } from "@/server/oauth/oauthProvider";
import { NextResponse, type NextRequest } from "next/server";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { getClientIP } from "@/server/utils/getClientIP";

const toolCallSchema = z.object({
  method: z.literal("tools/call"),
  params: z.object({ name: z.string() }),
});

interface McpAuth {
  userId: string
  authInfo: AuthInfo
}

function unauthorized(req: NextRequest, description: string): Response {
  const siteUrl = getSiteUrlFromReq(req);
  const resourceMetadataUrl = `${siteUrl}/.well-known/oauth-protected-resource/api/mcp`;
  return NextResponse.json({ error: "invalid_token", error_description: description }, {
    status: 401,
    headers: {
      "WWW-Authenticate": `Bearer error="invalid_token", error_description="${description}", resource_metadata="${resourceMetadataUrl}", scope="lesswrong:access"`,
    },
  });
}

/**
 * Validates the bearer token, if there is one. Returns a 401 response for a
 * token that is invalid, expired, or issued for another resource.
 */
async function authenticate(req: NextRequest): Promise<McpAuth | null | Response> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return null;
  }
  if (!authHeader.startsWith("Bearer ")) {
    return unauthorized(req, "Unsupported authorization scheme");
  }

  const bearerToken = authHeader.slice("Bearer ".length);
  let tokenInfo;
  try {
    tokenInfo = await validateAccessToken(bearerToken);
  } catch (e) {
    if (e instanceof OAuthError) {
      return unauthorized(req, e.message);
    }
    return unauthorized(req, "Invalid token");
  }

  // Validate resource binding (RFC 8707): if the token was issued for a specific
  // resource, it must match this MCP endpoint's canonical URL.
  if (tokenInfo.resource) {
    const siteUrl = getSiteUrlFromReq(req);
    const expectedResource = `${siteUrl}/api/mcp`;
    if (tokenInfo.resource !== expectedResource) {
      return unauthorized(req, "Token not issued for this resource");
    }
  }

  return {
    userId: tokenInfo.userId,
    authInfo: {
      token: bearerToken,
      clientId: tokenInfo.clientId,
      scopes: tokenInfo.scope.split(" ").filter(Boolean),
    },
  };
}

async function readJsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.clone().json();
  } catch {
    return undefined;
  }
}

function callsToolRequiringSignIn(body: unknown): boolean {
  const messages = Array.isArray(body) ? body : [body];
  return messages.some(message => {
    const toolCall = toolCallSchema.safeParse(message);
    return toolCall.success && toolRequiresSignIn(toolCall.data.params.name);
  });
}

function getCallerIp(req: NextRequest): string {
  const ip = getClientIP(req.headers);
  if (!ip) {
    throw new Error("MCP request has no client IP address");
  }
  return ip;
}

/**
 * Searching and reading need no sign-in, so initialize, tools/list and calls to
 * public tools are served without a token. A call to a tool that acts as the
 * user gets a 401 here, before the MCP SDK runs: clients only start sign-in on
 * an HTTP 401, which a tool handler can't send.
 */
async function handleMcpRequest(req: NextRequest): Promise<Response> {
  const auth = await authenticate(req);
  if (auth instanceof Response) {
    return auth;
  }

  const body = await readJsonBody(req);
  if (!auth && callsToolRequiringSignIn(body)) {
    return unauthorized(req, "Sign in to LessWrong to use this tool");
  }

  // Create a fresh server + transport per request
  const server = createMcpServer(getForumTypeForRequest(req), { kind: "external", userId: auth?.userId ?? null, ip: getCallerIp(req) });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);

  return await transport.handleRequest(req, {
    parsedBody: body,
    authInfo: auth?.authInfo,
  });
}

/**
 * The server is stateless and never sends server-initiated messages, so it
 * offers no GET stream and no sessions to DELETE. Clients accept a 405 for both.
 */
function methodNotAllowed(): Response {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

export async function GET() {
  return methodNotAllowed();
}

export async function POST(req: NextRequest) {
  return handleMcpRequest(req);
}

export async function DELETE() {
  return methodNotAllowed();
}
