import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { randomId } from "@/lib/random";
import OAuthClients from "@/server/collections/oAuthClients/collection";
import OAuthAuthorizationCodes from "@/server/collections/oAuthAuthorizationCodes/collection";
import OAuthAccessTokens from "@/server/collections/oAuthAccessTokens/collection";
import OAuthAuthorizationCodesRepo from "@/server/repos/OAuthAuthorizationCodesRepo";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";

const AUTHORIZATION_CODE_LIFETIME_MS = 10 * 60 * 1000; // 10 minutes
const ACCESS_TOKEN_LIFETIME_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

const PUBLIC_CLIENT_AUTH_METHOD = "none";
const DEFAULT_TOKEN_ENDPOINT_AUTH_METHOD = "client_secret_basic";
const TOKEN_ENDPOINT_AUTH_METHODS = ["client_secret_post", DEFAULT_TOKEN_ENDPOINT_AUTH_METHOD, PUBLIC_CLIENT_AUTH_METHOD];

export const mcpScope = "lesswrong:access";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("base64");
}

function constantTimeHashEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

interface RegisterClientArgs {
  clientName: string;
  redirectUris: string[];
  grantTypes?: string[];
  responseTypes?: string[];
  tokenEndpointAuthMethod?: string;
}

interface RegisterClientResult {
  client_id: string;
  client_secret?: string;
  token_endpoint_auth_method: string;
  client_name: string;
  redirect_uris: string[];
  grant_types: string[];
  response_types: string[];
}

async function registerClient(args: RegisterClientArgs): Promise<RegisterClientResult> {
  const { clientName, redirectUris, grantTypes, responseTypes } = args;
  const tokenEndpointAuthMethod = args.tokenEndpointAuthMethod ?? DEFAULT_TOKEN_ENDPOINT_AUTH_METHOD;

  if (!redirectUris || redirectUris.length === 0) {
    throw new OAuthError("invalid_client_metadata", "At least one redirect_uri is required");
  }

  if (!TOKEN_ENDPOINT_AUTH_METHODS.includes(tokenEndpointAuthMethod)) {
    throw new OAuthError("invalid_client_metadata", "Unsupported token_endpoint_auth_method");
  }

  const clientId = randomId();
  const clientSecret = tokenEndpointAuthMethod === PUBLIC_CLIENT_AUTH_METHOD ? undefined : randomBytes(32).toString("hex");

  const resolvedGrantTypes = grantTypes ?? ["authorization_code"];
  const resolvedResponseTypes = responseTypes ?? ["code"];

  await OAuthClients.rawInsert({
    _id: clientId,
    createdAt: new Date(),
    hashedSecret: clientSecret ? hashToken(clientSecret) : null,
    clientName,
    redirectUris,
    grantTypes: resolvedGrantTypes,
    responseTypes: resolvedResponseTypes,
  });

  serverCaptureEvent("mcpStage", {stage: "oauth_register", outcome: "ok", clientId, tokenEndpointAuthMethod});
  return {
    client_id: clientId,
    client_secret: clientSecret,
    token_endpoint_auth_method: tokenEndpointAuthMethod,
    client_name: clientName,
    redirect_uris: redirectUris,
    grant_types: resolvedGrantTypes,
    response_types: resolvedResponseTypes,
  };
}

interface CreateAuthorizationCodeArgs {
  clientId: string;
  userId: string;
  redirectUri: string;
  scope: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  resource?: string;
}

interface CreateAuthorizationCodeResult {
  code: string;
}

async function createAuthorizationCode(args: CreateAuthorizationCodeArgs): Promise<CreateAuthorizationCodeResult> {
  const { clientId, userId, redirectUri, scope, codeChallenge, codeChallengeMethod, resource } = args;

  const code = randomBytes(32).toString("hex");

  await OAuthAuthorizationCodes.rawInsert({
    _id: randomId(),
    createdAt: new Date(),
    hashedCode: hashToken(code),
    clientId,
    userId,
    redirectUri,
    scope,
    codeChallenge,
    codeChallengeMethod,
    expiresAt: new Date(Date.now() + AUTHORIZATION_CODE_LIFETIME_MS),
    used: false,
    resource: resource || null,
  });

  return { code };
}

async function exchangeCodeForToken(args: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  codeVerifier: string;
  resource?: string;
  defaultMcpResource: string;
}): Promise<{
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  scope: string;
}> {
  const { code, clientId, clientSecret, redirectUri, codeVerifier, resource } = args;

  const client = await OAuthClients.findOne({ _id: clientId });
  if (!client) {
    throw new OAuthError("invalid_client", "Unknown client");
  }
  const validCredentials = client.hashedSecret === null
    ? clientSecret === ""
    : constantTimeHashEquals(hashToken(clientSecret), client.hashedSecret);
  if (!validCredentials) {
    throw new OAuthError("invalid_client", "Invalid client credentials");
  }

  const hashedCode = hashToken(code);
  const authCode = await OAuthAuthorizationCodes.findOne({ hashedCode });
  if (!authCode) {
    throw new OAuthError("invalid_grant", "Invalid authorization code");
  }
  if (authCode.expiresAt < new Date()) {
    throw new OAuthError("invalid_grant", "Authorization code expired");
  }
  if (authCode.clientId !== clientId) {
    throw new OAuthError("invalid_grant", "Client mismatch");
  }
  if (authCode.redirectUri !== redirectUri) {
    throw new OAuthError("invalid_grant", "Redirect URI mismatch");
  }

  // Verify PKCE
  verifyCodeChallenge(codeVerifier, authCode.codeChallenge, authCode.codeChallengeMethod);

  // Validate resource parameter (RFC 8707)
  // If the authorization code was issued with a resource, the token request must provide the same resource
  if (authCode.resource) {
    if (!resource) {
      throw new OAuthError("invalid_grant", "Resource parameter required");
    }
    if (resource !== authCode.resource) {
      throw new OAuthError("invalid_grant", "Resource mismatch");
    }
  }

  // Public clients have no secret. Verify the grant before consuming it or revoking tokens on replay.
  const repo = new OAuthAuthorizationCodesRepo();
  if (!await repo.markCodeAsUsed(hashedCode)) {
    await OAuthAccessTokens.rawUpdateMany(
      { clientId, userId: authCode.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new OAuthError("invalid_grant", "Authorization code already used");
  }

  const defaultResource = authCode.scope.split(" ").includes(mcpScope) ? args.defaultMcpResource : null;
  const tokenResource = authCode.resource || resource || defaultResource;

  // Generate access token
  const accessToken = randomBytes(32).toString("hex");
  const expiresInSeconds = Math.floor(ACCESS_TOKEN_LIFETIME_MS / 1000);

  await OAuthAccessTokens.rawInsert({
    _id: randomId(),
    createdAt: new Date(),
    hashedToken: hashToken(accessToken),
    clientId,
    userId: authCode.userId,
    scope: authCode.scope,
    expiresAt: new Date(Date.now() + ACCESS_TOKEN_LIFETIME_MS),
    revokedAt: null,
    resource: tokenResource,
  });

  serverCaptureEvent("mcpStage", {stage: "oauth_token", outcome: "ok", clientId, userId: authCode.userId});
  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: expiresInSeconds,
    scope: authCode.scope,
  };
}

function verifyCodeChallenge(codeVerifier: string, codeChallenge: string, codeChallengeMethod: string): void {
  if (codeChallengeMethod !== "S256") {
    throw new OAuthError("invalid_request", "Unsupported code_challenge_method");
  }

  if (typeof codeVerifier !== "string" || !/^[a-zA-Z0-9._~-]{43,128}$/.test(codeVerifier)) {
    throw new OAuthError("invalid_grant", "Invalid PKCE verifier");
  }

  const expectedChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  if (!constantTimeHashEquals(expectedChallenge, codeChallenge)) {
    throw new OAuthError("invalid_grant", "PKCE verification failed");
  }
}

interface ValidatedToken {
  userId: string;
  clientId: string;
  scope: string;
  resource: string | null;
}

async function validateAccessToken(bearerToken: string): Promise<ValidatedToken> {
  const hashedToken = hashToken(bearerToken);
  const token = await OAuthAccessTokens.findOne({ hashedToken });

  if (!token) {
    throw new OAuthError("invalid_token", "Unknown token");
  }
  if (token.revokedAt) {
    throw new OAuthError("invalid_token", "Token revoked");
  }
  if (token.expiresAt < new Date()) {
    throw new OAuthError("invalid_token", "Token expired");
  }

  return {
    userId: token.userId,
    clientId: token.clientId,
    scope: token.scope,
    resource: token.resource ?? null,
  };
}

interface ValidateAuthorizationRequestArgs {
  clientId: string;
  redirectUri: string;
  responseType: string;
  codeChallenge?: string;
  codeChallengeMethod?: string;
}

async function validateAuthorizationRequest(args: ValidateAuthorizationRequestArgs): Promise<DbOAuthClient> {
  const { clientId, redirectUri, responseType, codeChallenge, codeChallengeMethod } = args;

  const client = await OAuthClients.findOne({ _id: clientId });
  if (!client) {
    throw new OAuthError("invalid_client", "Unknown client");
  }

  if (!client.redirectUris.includes(redirectUri)) {
    throw new OAuthError("invalid_request", "Invalid redirect_uri");
  }

  if (responseType !== "code") {
    throw new OAuthError("unsupported_response_type", "Only 'code' is supported");
  }

  if (!codeChallenge || !/^[a-zA-Z0-9_-]{43}$/.test(codeChallenge) || codeChallengeMethod !== "S256") {
    throw new OAuthError("invalid_request", "PKCE with S256 is required");
  }

  return client;
}

class OAuthError extends Error {
  code: string;

  constructor(code: string, description: string) {
    super(description);
    this.code = code;
  }

  toJSON() {
    return {
      error: this.code,
      error_description: this.message,
    };
  }
}

export {
  TOKEN_ENDPOINT_AUTH_METHODS,
  hashToken,
  registerClient,
  createAuthorizationCode,
  exchangeCodeForToken,
  validateAccessToken,
  validateAuthorizationRequest,
  OAuthError,
};
