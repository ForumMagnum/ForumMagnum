import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { captureException } from "@/lib/sentryWrapper";
import { exchangeCodeForToken, OAuthError } from "@/server/oauth/oauthProvider";
import { NextResponse, type NextRequest } from "next/server";

interface BasicAuthCredentials {
  clientId: string;
  clientSecret: string;
}

function parseBasicAuthorizationHeader(headerValue: string | null): BasicAuthCredentials | null {
  if (!headerValue?.startsWith("Basic ")) {
    return null;
  }

  const encodedCredentials = headerValue.slice("Basic ".length).trim();
  if (!encodedCredentials) {
    return null;
  }

  try {
    const decodedCredentials = atob(encodedCredentials);
    const separatorIndex = decodedCredentials.indexOf(":");
    if (separatorIndex < 0) {
      return null;
    }

    return {
      clientId: decodedCredentials.slice(0, separatorIndex),
      clientSecret: decodedCredentials.slice(separatorIndex + 1),
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let params: Record<string, string>;

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const text = await req.text();
      params = Object.fromEntries(new URLSearchParams(text));
    } else if (contentType.includes("application/json")) {
      params = await req.json();
    } else {
      throw new OAuthError("invalid_request", "Unsupported content type");
    }

    if (params.grant_type !== "authorization_code") {
      throw new OAuthError("unsupported_grant_type", "Expected an authorization code");
    }

    const authorization = req.headers.get("authorization");
    const basicAuthCredentials = parseBasicAuthorizationHeader(authorization);
    if (authorization !== null && (!basicAuthCredentials ||
      (params.client_id && params.client_id !== basicAuthCredentials.clientId) ||
      (params.client_secret && params.client_secret !== basicAuthCredentials.clientSecret))) {
      throw new OAuthError("invalid_client", "Invalid client credentials");
    }

    const result = await exchangeCodeForToken({
      code: params.code ?? "",
      clientId: basicAuthCredentials?.clientId ?? params.client_id ?? "",
      clientSecret: basicAuthCredentials?.clientSecret ?? params.client_secret ?? "",
      redirectUri: params.redirect_uri ?? "",
      codeVerifier: params.code_verifier ?? "",
      resource: params.resource,
      defaultMcpResource: `${getSiteUrlFromReq(req)}/api/mcp`,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Pragma": "no-cache",
      },
    });
  } catch (e) {
    if (e instanceof OAuthError) {
      serverCaptureEvent("mcpStage", {stage: "oauth_token", outcome: e.code});
      return NextResponse.json(e.toJSON(), { status: 400 });
    }
    captureException(e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
