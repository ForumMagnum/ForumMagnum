import "../integrationTestSetup";
import { createHash, randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { createDummyUser } from "../utils";
import { randomId } from "@/lib/random";
import { hashLoginToken } from "@/server/loginTokens";
import LoginTokens from "@/server/collections/loginTokens/collection";
import { validateAccessToken } from "@/server/oauth/oauthProvider";
import { GET as consent, POST as authorize } from "../../../../app/oauth/authorize/route";
import { POST as register } from "../../../../app/oauth/register/route";
import { POST as token } from "../../../../app/oauth/token/route";

const site = "https://www.lesswrong.com";
const resource = site + "/api/mcp";
const callback = "http://127.0.0.1:4711/callback?existing=1";
const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");

async function registration(method?: string) {
  const response = await register(new NextRequest(site + "/oauth/register", {
    method: "POST",
    body: JSON.stringify({redirect_uris: [callback], token_endpoint_auth_method: method}),
  }));
  expect(response.status).toBe(201);
  return response.json();
}

async function login() {
  const user = await createDummyUser();
  const loginToken = randomId();
  await LoginTokens.rawInsert({
    _id: randomId(), hashedToken: hashLoginToken(loginToken), userId: user._id, createdAt: new Date(), loggedOutAt: null,
  });
  return {loginToken, user};
}

async function submit(clientId: string, loginToken: string, decision = "allow", audience = resource) {
  const params = new URLSearchParams({
    client_id: clientId, redirect_uri: callback, response_type: "code", scope: "lesswrong:access",
    code_challenge: challenge, code_challenge_method: "S256", state: "round trip", resource: audience,
  });
  const endpoint = site + "/oauth/authorize";
  const headers = {cookie: "loginToken=" + loginToken};
  const page = await consent(new NextRequest(endpoint + "?" + params, {headers}));
  expect(page.status).toBe(200);
  expect(await page.text()).toContain(challenge);
  params.set("decision", decision);
  const response = await authorize(new NextRequest(endpoint, {method: "POST", headers, body: params}));
  expect(response.status).toBe(303);
  const redirected = new URL(response.headers.get("location") ?? "");
  expect(redirected.origin + redirected.pathname).toBe("http://127.0.0.1:4711/callback");
  expect(redirected.searchParams.get("existing")).toBe("1");
  expect(redirected.searchParams.get("state")).toBe("round trip");
  return redirected.searchParams;
}

function exchange(clientId: string, code: string, params: Record<string, string> = {}, headers?: Record<string, string>) {
  return token(new NextRequest(site + "/oauth/token", {
    method: "POST", headers: {
      "x-forwarded-for": "127.0.0.1", "x-forwarded-host": "www.lesswrong.com", "x-forwarded-proto": "https", ...headers,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code", client_id: clientId, code, redirect_uri: callback,
      code_verifier: verifier, resource, ...params,
    }),
  }));
}

describe("MCP connector consent and exchange", () => {
  it("redirects a consent POST to a GET callback and never issues a code on denial", async () => {
    const {loginToken} = await login();
    const client = await registration();
    const approved = await submit(client.client_id, loginToken);
    expect(approved.get("code")).toBeTruthy();
    const denied = await submit(client.client_id, loginToken, "deny");
    expect(denied.get("error")).toBe("access_denied");
    expect(denied.has("code")).toBe(false);
  });

  it("exchanges a public client's single-use code with S256 and the original resource", async () => {
    const {loginToken, user} = await login();
    const client = await registration("none");
    expect(client).not.toHaveProperty("client_secret");
    expect(client.token_endpoint_auth_method).toBe("none");
    const approved = await submit(client.client_id, loginToken);
    const code = approved.get("code") ?? "";
    expect((await exchange(client.client_id, code, {client_secret: "unexpected"})).status).toBe(400);
    const wrongProof = {code_verifier: "x".repeat(43)};
    expect((await exchange(client.client_id, code, wrongProof)).status).toBe(400);
    const result = await exchange(client.client_id, code);
    expect(result.status).toBe(200);
    const {access_token} = await result.json();
    expect((await exchange(client.client_id, code, wrongProof)).status).toBe(400);
    expect(await validateAccessToken(access_token)).toEqual({
      userId: user._id, clientId: client.client_id, scope: "lesswrong:access", resource,
    });
    expect((await exchange(client.client_id, code)).status).toBe(400);
    await expect(validateAccessToken(access_token)).rejects.toThrow("revoked");
    const badParams: Record<string, string>[] = [{code_verifier: ""}, {code_verifier: "x".repeat(43)}, {resource: site}, {redirect_uri: site}];
    for (const invalid of badParams) {
      const next = await submit(client.client_id, loginToken);
      const failure = await exchange(client.client_id, next.get("code") ?? "", invalid);
      expect(failure.status).toBe(400);
    }
  });

  it("binds grants without an explicit audience to the token request or canonical MCP resource", async () => {
    const {loginToken} = await login();
    const {client_id} = await registration("none");
    for (const requested of ["", site + "/other"]) {
      const approved = await submit(client_id, loginToken, "allow", "");
      const response = await exchange(client_id, approved.get("code") ?? "", {resource: requested});
      expect(response.status).toBe(200);
      const {access_token} = await response.json();
      expect((await validateAccessToken(access_token)).resource).toBe(requested || resource);
    }
  });

  it("continues to require confidential clients' secrets in addition to PKCE", async () => {
    const {loginToken} = await login();
    for (const method of [undefined, "client_secret_post"]) {
      const client = await registration(method);
      const approved = await submit(client.client_id, loginToken);
      const code = approved.get("code") ?? "";
      expect((await exchange(client.client_id, code)).status).toBe(400);
      expect((await exchange(client.client_id, code, {client_secret: "wrong"})).status).toBe(400);
      const result = method
        ? await exchange(client.client_id, code, {client_secret: client.client_secret})
        : await exchange(client.client_id, code, {}, {authorization: "Basic " + btoa(client.client_id + ":" + client.client_secret)});
      expect(result.status).toBe(200);
    }
  });
});
