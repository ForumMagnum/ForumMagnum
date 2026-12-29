import { getForumTypeForRequest } from "@/server/utils/requestUtil";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "./mcpServer";
import { validateAccessToken, OAuthError } from "@/server/oauth/oauthProvider";
import { NextResponse, type NextRequest } from "next/server";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";

function unauthorized(req: NextRequest, description: string): Response {
  const siteUrl = getSiteUrlFromReq(req);
  return NextResponse.json({ error: "unauthorized", error_description: description }, {
    status: 401,
    headers: {
      "WWW-Authenticate": `Bearer resource="${siteUrl}/api/mcp"`,
    },
  });
}

// GET and DELETE are deliberately not exported, so that Next answers them with a
// 405. The SDK transport would answer a GET with an event stream for messages
// from the server; we never send any, so it would stay open until the function
// times out, and clients would then reconnect.
export async function POST(req: NextRequest): Promise<Response> {
  // Extract and validate bearer token
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return unauthorized(req, "Missing bearer token");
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

  // Create a fresh server + transport per request
  const server = createMcpServer(getForumTypeForRequest(req));
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);

  // Handle the request, passing auth info
  const response = await transport.handleRequest(req, {
    authInfo: {
      token: bearerToken,
      clientId: tokenInfo.clientId,
      scopes: tokenInfo.scope.split(" ").filter(Boolean),
    },
  });

  return response;
}
