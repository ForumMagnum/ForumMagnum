import { TOKEN_ENDPOINT_AUTH_METHODS, mcpScope } from "@/server/oauth/oauthProvider";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const siteUrl = getSiteUrlFromReq(req);

  return NextResponse.json({
    issuer: siteUrl,
    authorization_endpoint: `${siteUrl}/oauth/authorize`,
    token_endpoint: `${siteUrl}/oauth/token`,
    registration_endpoint: `${siteUrl}/oauth/register`,
    code_challenge_methods_supported: ["S256"],
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    scopes_supported: [mcpScope, "lesswrong:home-design"],
    revocation_endpoint: `${siteUrl}/oauth/revoke`,
    token_endpoint_auth_methods_supported: TOKEN_ENDPOINT_AUTH_METHODS,
    revocation_endpoint_auth_methods_supported: TOKEN_ENDPOINT_AUTH_METHODS,
  });
}
