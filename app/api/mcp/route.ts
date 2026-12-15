import { getForumTypeForRequest } from "@/server/utils/requestUtil";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import { z } from "zod";
import { createMcpServer, toolRequiresSignIn } from "./mcpServer";
import { validateAccessToken, OAuthError } from "@/server/oauth/oauthProvider";
import { NextResponse, type NextRequest } from "next/server";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";

const toolCallSchema = z.object({
  method: z.literal("tools/call"),
  params: z.object({ name: z.string() }),
});

const agentIdSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$/);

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
async function authenticate(req: NextRequest): Promise<AuthInfo | null | Response> {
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
    token: bearerToken,
    clientId: tokenInfo.clientId,
    scopes: tokenInfo.scope.split(" ").filter(Boolean),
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

/**
 * Every caller names itself in the URL (`/api/mcp?agent=my-agent`), where the
 * firewall can match on it. The name is the caller's own choice and isn't
 * checked against anything.
 */
function getAgentId(req: NextRequest): string | Response {
  const agentId = agentIdSchema.safeParse(req.nextUrl.searchParams.get("agent"));
  if (agentId.success) {
    return agentId.data;
  }
  const exampleUrl = `${getSiteUrlFromReq(req)}/api/mcp?agent=my-agent-name`;
  return NextResponse.json({
    error: "missing_agent",
    error_description: `Name your agent in the URL, like ${exampleUrl}. The name is 2 to 64 letters, digits, dots, dashes or underscores.`,
  }, { status: 400 });
}

/**
 * Searching and reading need no sign-in, so initialize, tools/list and calls to
 * public tools are served without a token. A call to a tool that acts as the
 * user gets a 401 here, before the MCP SDK runs: clients only start sign-in on
 * an HTTP 401, which a tool handler can't send.
 */
async function handleMcpRequest(req: NextRequest): Promise<Response> {
  const agentId = getAgentId(req);
  if (agentId instanceof Response) {
    return agentId;
  }

  const authInfo = await authenticate(req);
  if (authInfo instanceof Response) {
    return authInfo;
  }

  const body = await readJsonBody(req);
  if (!authInfo && callsToolRequiringSignIn(body)) {
    return unauthorized(req, "Sign in to LessWrong to use this tool");
  }

  // Create a fresh server + transport per request
  const server = createMcpServer(getForumTypeForRequest(req), { signedIn: !!authInfo, agentId });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);

  return await transport.handleRequest(req, {
    parsedBody: body,
    authInfo: authInfo ?? undefined,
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
