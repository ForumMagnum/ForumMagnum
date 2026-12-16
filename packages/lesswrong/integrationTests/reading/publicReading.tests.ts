import "../integrationTestSetup";
import { NextRequest } from "next/server";
import { hashLoginToken } from "@/server/loginTokens";
import * as analytics from "@/server/analytics/serverAnalyticsWriter";
import { createDummyComment, createDummyPost, createDummyUser, createDummyRevision } from "../utils";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { POST as fetchDocuments } from "../../../../app/api/v1/fetch/route";

jest.mock("@/server/analytics/serverAnalyticsWriter", () => ({
  __esModule: true,
  ...jest.requireActual<object>("@/server/analytics/serverAnalyticsWriter"),
}));

function request(items: unknown, suffix = "?agent=research-test") {
  return new NextRequest("https://www.lesswrong.com/api/v1/fetch" + suffix, {method: "POST", body: JSON.stringify(items)});
}

describe("Public research reads", () => {
  it("rejects malformed batches and missing, repeated or invalid caller labels", async () => {
    for (const suffix of ["", "?agent=bad%20name", "?agent=one&agent=two", "?agent=_foo"]) {
      expect((await fetchDocuments(request([{ref: "post:id"}], suffix))).status).toBe(400);
    }
    for (const value of [{}, [], Array(51).fill({ref: "post:id"}), [{ref: "x".repeat(262144)}]]) {
      expect((await fetchDocuments(request(value))).status).toBe(400);
    }
  });

  it("attributes a signed-in caller without granting their access or logging their inputs", async () => {
    const user = await createDummyUser({isAdmin: true});
    const post = await createDummyPost(user, {draft: true});
    const {LoginTokens} = createAnonymousContext();
    const token = "secret-test-token";
    await LoginTokens.rawInsert({userId: user._id, createdAt: new Date(), hashedToken: hashLoginToken(token), loggedOutAt: null});
    const capture = jest.spyOn(analytics, "serverCaptureEvent");
    try {
      const req = request([{ref: `post:${post._id}`}, {key: "sensitive-key", ref: "post:id", unknown: "secret"}]);
      req.headers.set("loginToken", token);
      req.headers.set("X-Run-Id", "fixture-run");
      req.headers.set("X-Retry-Attempt", "2");
      const response = await fetchDocuments(req);
      expect(await response.json()).toEqual([{status: "unavailable"}, expect.objectContaining({status: "invalid"})]);
      const events = capture.mock.calls.filter(([type]) => type === "researchApiCall");
      expect(events).toHaveLength(1);
      expect(events[0][1]).toMatchObject({
        agent: "research-test", operation: "fetch", runId: "fixture-run", retryAttempt: 2, transport: "http",
        userId: user._id, requestId: response.headers.get("X-Request-Id"), items: 2, completed: 0,
        outcomes: ["unavailable", "invalid"], backendWork: {sql: {calls: expect.any(Number)}},
      });
      const logged = JSON.stringify(events);
      for (const secret of [token, post._id, "sensitive-key", "secret"]) expect(logged).not.toContain(secret);
    } finally {
      capture.mockRestore();
    }
  });

  it("defers excess output and allows the caller to retry just the unfinished items", async () => {
    const user = await createDummyUser();
    const data = "言".repeat(45001);
    const post = await createDummyPost(user, {contents: {originalContents: {type: "markdown", data}}});
    const items = Array.from({length: 30}, (_, i) => ({key: String(i), ref: `post:${post._id}`}));
    const results = await (await fetchDocuments(request(items))).json();
    const retry = items.filter((item, i) => {
      expect(results[i].key).toBe(item.key);
      return results[i].status === "deferred";
    });
    expect(retry.length).toBeGreaterThan(0);
    expect(retry.length).toBeLessThan(items.length);
    const retried = await (await fetchDocuments(request(retry))).json();
    for (const [index, item] of retry.entries()) {
      expect(retried[index]).toMatchObject({key: item.key, status: "ok", nextCursor: expect.any(String)});
    }
  });

  it("checks parent identity, field access and current visibility independently of sibling inputs", async () => {
    const {Posts, Comments} = createAnonymousContext();
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const other = await createDummyPost(user);
    const comment = await createDummyComment(user, {postId: post._id});
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {hideAuthor: true, hideKarma: true, baseScore: 42}});
    const ref = `comment:${comment._id}`;
    const url = `https://www.lesswrong.com/posts/${post._id}/example`;
    const res = await fetchDocuments(request([
      {ref}, {ref: `${url}?commentId=${comment._id}`, fields: ["ref"]},
      {key: "bad", ref, typo: true}, {ref: `/posts/${other._id}/example/comment/${comment._id}`},
      {ref: `/s/sequenceId/p/${post._id}#${comment._id}`, fields: ["ref"]},
      {ref: `post:${post._id}`}, {ref: "post:missing"},
    ]));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([
      expect.objectContaining({status: "ok", ref, body: expect.stringContaining("test comment"), byline: null, karma: null}),
      {status: "ok", ref}, expect.objectContaining({status: "invalid", key: "bad"}),
      {status: "unavailable"}, {status: "ok", ref},
      expect.objectContaining({status: "ok", body: expect.stringContaining("test post")}), {status: "unavailable"},
    ]);
    const aliases = await fetchDocuments(request([
      {ref: `/api/post/${post._id}/comments/${comment._id}`, fields: ["ref"]},
      {ref: `${url}?commentId=bad`},
      {ref: `${url}?commentId=${comment._id}#${other._id}`},
      {ref: `https://example.org/posts/${post._id}`},
      {ref: `${url}#heading`, fields: ["ref"]},
    ]));
    expect(await aliases.json()).toEqual([
      {status: "ok", ref}, {status: "unavailable"}, {status: "unavailable"}, {status: "unavailable"},
      {status: "ok", ref: `post:${post._id}`},
    ]);
    await Posts.rawUpdateOne({_id: post._id}, {$set: {onlyVisibleToLoggedIn: true}});
    const hidden = await fetchDocuments(request([{ref}, {ref: `post:${post._id}`}]));
    expect(await hidden.json()).toEqual([{status: "unavailable"}, {status: "unavailable"}]);
  });
  it("resumes Markdown without splitting Unicode, and rejects a stale continuation after an edit", async () => {
    const context = createAnonymousContext();
    const user = await createDummyUser();
    const original = "x".repeat(44999) + "🦊 and [one link](https://example.org/).";
    const post = await createDummyPost(user, {contents: {originalContents: {type: "markdown", data: original}}});
    const ref = `post:${post._id}`;
    const [first] = await (await fetchDocuments(request([{ref}]))).json();
    expect(first.status).toBe("ok");
    expect(first.body).toHaveLength(44999);
    const cursor = first.nextCursor;
    const [last, bad] = await (await fetchDocuments(request([{ref, cursor}, {ref, cursor: "bad"}]))).json();
    expect(first.body + last.body).toBe(original);
    expect(last.nextCursor).toBeUndefined();
    expect(bad.status).toBe("invalid_cursor");
    const changed = await createDummyRevision({
      user, collectionName: "Posts", documentId: post._id, fieldName: "contents", version: "1.1.0", draft: false,
      originalContents: {type: "markdown", data: "Edited."},
    }, context);
    await context.Posts.rawUpdateOne({_id: post._id}, {$set: {contents_latest: changed._id}});
    const [stale] = await (await fetchDocuments(request([{ref, cursor}]))).json();
    expect(stale.status).toBe("changed");
    await context.Posts.rawUpdateOne({_id: post._id}, {$set: {draft: true}});
    const [privateResult] = await (await fetchDocuments(request([{ref, cursor}]))).json();
    expect(privateResult).toEqual({status: "unavailable"});
  });
});
