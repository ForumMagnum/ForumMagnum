import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { captureException } from "@/lib/sentryWrapper";
import { registerClient, OAuthError } from "@/server/oauth/oauthProvider";
import { isLocalhost } from "@/server/utils/getSiteUrl";
import { NextResponse, type NextRequest } from "next/server";

function isValidRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === "https:") {
      return true;
    }
    if (parsed.protocol === "http:" && isLocalhost(parsed.hostname)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const redirectUris: string[] = body.redirect_uris ?? [];
    if (!Array.isArray(redirectUris) || !redirectUris.every(uri => typeof uri === "string" && isValidRedirectUri(uri))) {
      throw new OAuthError("invalid_client_metadata", "Redirect URIs must use HTTPS or a localhost URL");
    }

    const result = await registerClient({
      clientName: body.client_name ?? "Unknown",
      redirectUris,
      grantTypes: body.grant_types,
      responseTypes: body.response_types,
      tokenEndpointAuthMethod: body.token_endpoint_auth_method,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    if (e instanceof OAuthError) {
      serverCaptureEvent("mcpStage", {stage: "oauth_register", outcome: e.code});
      return NextResponse.json(e.toJSON(), { status: 400 });
    }
    captureException(e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
