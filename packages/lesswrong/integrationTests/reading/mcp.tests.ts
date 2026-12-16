import "../integrationTestSetup";
import { NextRequest } from "next/server";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createDummyComment, createDummyPost, createDummyUser } from "../utils";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { indexResearchDocuments } from "@/server/search/researchEmbeddings";
import { researchVectorSize } from "@/lib/collections/researchEmbeddings/newSchema";
import { randomId } from "@/lib/random";
import { hashToken } from "@/server/oauth/oauthProvider";
import OAuthAccessTokens from "@/server/collections/oAuthAccessTokens/collection";
import { GET, DELETE as deleteSession, POST } from "../../../../app/api/mcp/route";
import { GET as metadata } from "../../../../app/.well-known/oauth-protected-resource/api/mcp/route";

jest.mock("@/server/voyage/client", () => ({
  ...jest.requireActual<object>("@/server/voyage/client"),
  getEmbeddingsFromApi: async (input: string | Record<string, string>) => {
    const vector = Array<number>(researchVectorSize).fill(1);
    return {model: "fixture", embeddings: typeof input === "string" ? vector : Object.fromEntries(Object.keys(input).map(key => [key, vector]))};
  },
  VOYAGE_MODEL: "fixture",
}));

const endpoint = "http://localhost:3000/api/mcp";
const label = "?agent=integration";
const headers = {
  "content-type": "application/json", accept: "application/json, text/event-stream",
  "x-forwarded-for": "127.0.0.1", "x-forwarded-host": "localhost", "x-forwarded-port": "3000",
};
const initialize = {
  jsonrpc: "2.0", id: 1, method: "initialize",
  params: {protocolVersion: "2025-11-25", capabilities: {}, clientInfo: {name: "test", version: "1"}},
};

function rpc(message: unknown, authorization?: string, suffix = label) {
  return POST(new NextRequest(endpoint + suffix, {
    method: "POST", headers: authorization === undefined ? headers : {...headers, authorization}, body: JSON.stringify(message),
  }));
}

function tool(name: string, args: object = {}) {
  return {jsonrpc: "2.0", id: 2, method: "tools/call", params: {name, arguments: args}};
}

async function issueToken(userId: string, options: Partial<DbOAuthAccessToken> = {}) {
  const bearer = randomId();
  await OAuthAccessTokens.rawInsert({
    _id: randomId(), hashedToken: hashToken(bearer), scope: "lesswrong:access", resource: endpoint,
    userId, clientId: randomId(), createdAt: new Date(), expiresAt: new Date(Date.now() + 60000), revokedAt: null, ...options,
  });
  return "Bearer " + bearer;
}

async function sdkRequest(url: URL | string, init?: RequestInit) {
  expect(url.toString()).toBe(endpoint + label);
  if (init?.method === "GET") return GET();
  return POST(new NextRequest(url, {method: init?.method, body: init?.body, headers: init?.headers}));
}

describe("Public and protected MCP tools", () => {
  it("requires a unique caller on every POST, rejects invalid supplied tokens and declines streaming", async () => {
    for (const suffix of ["", "?agent=a", "?agent=bad%20name", "?agent=one&agent=two"]) {
      const result = await rpc(initialize, undefined, suffix);
      expect(result.status).toBe(400);
      expect(await result.text()).toContain("?agent=atlas-review");
    }
    expect((await rpc(tool("read_post"), undefined, "")).status).toBe(400);
    expect((await rpc({...initialize, method: "tools/list"}, undefined, "")).status).toBe(400);
    expect((await rpc(initialize)).status).toBe(200);
    const user = await createDummyUser();
    const expired = await issueToken(user._id, {expiresAt: new Date(0)});
    const wrong = await issueToken(user._id, {resource: endpoint + label});
    const revoked = await issueToken(user._id, {revokedAt: new Date()});
    for (const value of ["", "Basic bad", "Bearer bad", expired, wrong, revoked]) {
      expect((await rpc(initialize, value)).status).toBe(401);
      expect((await rpc(tool("fetch", {items: [{ref: "post:id"}]}), value)).status).toBe(401);
    }
    expect(GET().status).toBe(405);
    expect(deleteSession().status).toBe(405);
  });

  it("challenges all editor tools before argument validation and advertises a stable audience", async () => {
    const user = await createDummyUser();
    const other = await issueToken(user._id, {scope: "lesswrong:home-design"});
    for (const name of ["read_post", "comment_on_draft", "replace_text", "replace_widget", "delete_block", "insert_block"]) {
      const denied = await rpc(tool(name));
      expect(denied.status).toBe(401);
      const challenge = denied.headers.get("www-authenticate");
      expect(challenge).toContain('scope="lesswrong:access"');
      expect(challenge).toContain('resource_metadata="http://localhost:3000/.well-known/oauth-protected-resource/api/mcp"');
      const forbidden = await rpc(tool(name), other);
      expect(forbidden.status).toBe(403);
      expect(forbidden.headers.get("www-authenticate")).toContain('error="insufficient_scope"');
    }
    const resource = await metadata(new NextRequest("http://localhost:3000/.well-known/oauth-protected-resource/api/mcp", {headers}));
    expect((await resource.json()).resource).toBe(endpoint);
    expect((await rpc([tool("search"), {...tool("read_post"), id: 3}])).status).toBe(401);
    expect((await rpc([tool("search"), {...tool("fetch"), id: 3}])).status).toBe(400);
    expect((await rpc(tool("fetch", {items: [{ref: "a".repeat(262144)}]}))).status).toBe(400);
  });

  it("supports named SDK discovery and research with per-item errors, transformed dates and continuations", async () => {
    const client = new Client({name: "research", version: "1"});
    await client.connect(new StreamableHTTPClientTransport(new URL(endpoint + label), {fetch: sdkRequest}));
    try {
      const {tools} = await client.listTools();
      expect(tools).toHaveLength(10);
      expect(tools.find(t => t.name === "search")?.inputSchema.properties).toMatchObject({
        items: {type: "array", minItems: 1, maxItems: 50, items: {properties: {publishedAfter: expect.any(Object)}}},
      });
      const user = await createDummyUser();
      const post = await createDummyPost(user, {contents: {originalContents: {type: "markdown", data: "x".repeat(45005)}}});
      const comment = await createDummyComment(user, {postId: post._id});
      const ref = "post:" + post._id;
      await indexResearchDocuments("post", [post._id]);
      const search = await client.callTool({name: "search", arguments: {items: [
        {query: "example", mode: "semantic", publishedAfter: "1990-01-01", fields: ["ref"]},
        {key: "broken", bad: true},
      ]}});
      expect(search.structuredContent).toMatchObject({results: [{status: "ok", hits: [{ref}]}, {key: "broken", status: "invalid"}]});
      await indexResearchDocuments("comment", [comment._id]);
      const similar = await client.callTool({name: "search", arguments: {items: [{seedRef: ref, fields: ["ref"]}]}});
      expect(similar.structuredContent).toMatchObject({results: [{status: "ok", hits: [{ref: "comment:" + comment._id}]}]});
      const result = CallToolResultSchema.parse(await client.callTool({name: "fetch", arguments: {items: [{ref}]}}));
      const text = result.content[0];
      if (text.type !== "text") throw new Error("Expected a text representation");
      const parsed = JSON.parse(text.text);
      expect(result.structuredContent).toEqual(parsed);
      const cursor = parsed.results[0].nextCursor;
      expect(cursor).toBeTruthy();
      const rest = await client.callTool({name: "fetch", arguments: {items: [{ref, cursor}]}});
      expect(rest.structuredContent).toMatchObject({results: [{status: "ok", body: "xxxxx"}]});
      const replies = await client.callTool({name: "get_comments", arguments: {items: [{ref, depth: 1}]}});
      expect(replies.structuredContent).toMatchObject({results: [{status: "ok", comments: [{ref: "comment:" + comment._id}]}]});
      const links = await client.callTool({name: "get_links", arguments: {items: [{ref}]}});
      expect(links.structuredContent).toMatchObject({results: [{status: "ok", links: []}]});
    } finally {
      await client.close();
    }
  });

  it("keeps signed-in research at guest scope and bounds the combined wire result", async () => {
    const user = await createDummyUser();
    const auth = await issueToken(user._id);
    const post = await createDummyPost(user, {contents: {originalContents: {type: "markdown", data: "言".repeat(45001)}}});
    const ref = "post:" + post._id;
    const comment = await createDummyComment(user, {postId: post._id});
    const {Comments, Posts} = createAnonymousContext();
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {hideAuthor: true, hideKarma: true, baseScore: 42}});
    const hidden = await rpc(tool("fetch", {items: [{ref: "comment:" + comment._id}]}), auth);
    expect((await hidden.json()).result.structuredContent.results[0]).toMatchObject({status: "ok", karma: null, byline: null});
    const batch = await rpc(tool("fetch", {items: Array(20).fill({ref})}), auth);
    expect(batch.headers.get("X-Request-Id")).toBeTruthy();
    const wire = await batch.text();
    expect(Buffer.byteLength(wire)).toBeLessThan(1600000);
    const {results} = JSON.parse(wire).result.structuredContent;
    expect(results).toContainEqual(expect.objectContaining({status: "ok", nextCursor: expect.any(String)}));
    expect(results).toContainEqual({status: "deferred", retryAfter: 1});
    await Posts.rawUpdateOne({_id: post._id}, {$set: {draft: true}});
    const draft = await rpc(tool("fetch", {items: [{ref}]}), auth);
    expect((await draft.json()).result.structuredContent.results).toEqual([{status: "unavailable"}]);
  });
});
