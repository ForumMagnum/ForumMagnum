import "../integrationTestSetup";
import { NextRequest } from "next/server";
import { createDummyComment, createDummyPost, createDummyRevision, createDummyUser } from "../utils";
import { hideUnreviewedAuthorCommentsSettings } from "@/lib/instanceSettings";
import { recomputePingbacks } from "@/server/pingbacks";
import { sharedSettings } from "@/server/settings/sharedSettings";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { POST as comments } from "../../../../app/api/v1/get_comments/route";
import { POST as links } from "../../../../app/api/v1/get_links/route";
import { POST as fetchDocuments } from "../../../../app/api/v1/fetch/route";

async function request(route: typeof comments, items: unknown[]) {
  const req = new NextRequest("https://www.lesswrong.com/api/v1/test?agent=relationships", {
    method: "POST", body: JSON.stringify(items),
  });
  return (await route(req)).json();
}

function markdown(data: string) {
  return {originalContents: {type: "markdown", data}} as const;
}

describe("Public discussions and links", () => {
  afterEach(() => { jest.restoreAllMocks(); });

  it("selects the branch before paging and counts only visible direct replies", async () => {
    jest.spyOn(hideUnreviewedAuthorCommentsSettings, "get").mockReturnValue(sharedSettings.hideUnreviewedAuthorComments);
    const user = await createDummyUser();
    const {Comments, Posts} = createAnonymousContext();
    const post = await createDummyPost(user, {question: true});
    const postId = post._id;
    const answer = await createDummyComment(user, {postId, answer: true});
    const other = await createDummyComment(user, {postId});
    const a = await createDummyComment(user, {postId, parentCommentId: answer._id});
    const b = await createDummyComment(user, {postId, parentCommentId: answer._id});
    const child = await createDummyComment(user, {postId, parentCommentId: a._id});
    const hidden = await createDummyComment(user, {postId, parentCommentId: answer._id});
    const pending = await createDummyComment(user, {postId, parentCommentId: answer._id});
    await Comments.rawUpdateOne({_id: answer._id}, {$set: {postedAt: new Date("2014-01-01"), authorIsUnreviewed: true}});
    await Comments.rawUpdateOne({_id: other._id}, {$set: {postedAt: new Date("2015-01-01")}});
    await Comments.rawUpdateOne({_id: a._id}, {$set: {postedAt: new Date("2016-01-01"), baseScore: -1}});
    await Comments.rawUpdateOne({_id: b._id}, {$set: {postedAt: new Date("2017-01-01"), baseScore: 500, hideKarma: true}});
    await Comments.rawUpdateOne({_id: child._id}, {$set: {postedAt: new Date("2018-01-01"), baseScore: 3}});
    await Comments.rawUpdateOne({_id: hidden._id}, {$set: {retracted: true}});
    await Comments.rawUpdateOne({_id: pending._id}, {$set: {postedAt: new Date("2025-01-01"), authorIsUnreviewed: true}});

    const ref = `post:${postId}`, root = `comment:${answer._id}`;
    const aRef = `comment:${a._id}`, bRef = `comment:${b._id}`, childRef = `comment:${child._id}`;
    const branch = {ref: root, order: "depth_first", siblingOrder: "old", fields: ["ref"], limit: 1};
    const [top, direct, first, flat, up, old, tree, unavailable, invalid] = await request(comments, [
      {ref, depth: 1, order: "old", fields: ["replyCount"]},
      {ref: root, depth: 1, order: "top", fields: ["ref", "karma", "replyCount"]},
      branch,
      {ref: root, order: "new", fields: ["ref"]},
      {ref: childRef, direction: "ancestors", fields: ["parentRef", "threadRef"]},
      {ref: root, order: "old", fields: ["ref"]},
      {ref: root, fields: ["body", "excerpt", "replyCount"]},
      {ref: `comment:${hidden._id}`},
      {ref, direction: "ancestors"},
    ]);
    expect(top.comments).toEqual([{ref: root, replyCount: 2}, {ref: `comment:${other._id}`, replyCount: 0}]);
    const lists = await request(comments, [`/api/post/${postId}/comments`, `/posts/${postId}/slug/comment`]
      .map(ref => ({ref, depth: 1, order: "old", fields: ["replyCount"]})));
    for (const list of lists) expect(list.comments).toEqual(top.comments);
    expect(direct.comments).toEqual([{ref: aRef, karma: -1, replyCount: 1}, {ref: bRef, karma: null, replyCount: 0}]);
    expect(first.comments).toEqual([{ref: aRef}]);
    expect(flat.comments).toEqual([{ref: childRef}, {ref: bRef}, {ref: aRef}]);
    expect(up.comments).toEqual([{ref: aRef, parentRef: root, threadRef: root}, {ref: root, parentRef: null, threadRef: root}]);
    expect(old.comments).toEqual([{ref: aRef}, {ref: bRef}, {ref: childRef}]);
    expect(tree.comments[0]).toMatchObject({ref: aRef, replyCount: 1, body: "This is a test comment", excerpt: "This is a test comment"});
    expect(unavailable.status).toBe("unavailable");
    expect(invalid.status).toBe("invalid");
    const [rest, changed] = await request(comments, [
      {...branch, cursor: first.nextCursor, limit: 2}, {...branch, cursor: first.nextCursor, depth: 1},
    ]);
    expect(rest.comments).toEqual([{ref: childRef}, {ref: bRef}]);
    expect(rest.nextCursor).toBeUndefined();
    expect(changed.status).toBe("invalid_cursor");
    await Comments.rawUpdateOne({_id: a._id}, {$set: {deleted: true}});
    const [ancestors, removed] = await request(comments, [
      {ref: childRef, direction: "ancestors"}, {ref: root, fields: ["ref"]},
    ]);
    expect(ancestors.comments).toEqual([]);
    expect(removed.comments).toEqual([{ref: bRef}]);
    const [orphan] = await request(fetchDocuments, [{ref: childRef, fields: ["parentRef"]}]);
    expect(orphan.parentRef).toBe("unavailable");
    await Posts.rawUpdateOne({_id: postId}, {$set: {draft: true}});
    expect(await request(comments, [{ref}, {ref: childRef}])).toEqual([{status: "unavailable"}, {status: "unavailable"}]);
  }, 30000);

  it.each([null, "bad date"])("hides unreviewed comments with an unusable cutoff (%p)", async cutoff => {
    jest.spyOn(hideUnreviewedAuthorCommentsSettings, "get").mockReturnValue(cutoff);
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const pending = await createDummyComment(user, {postId: post._id});
    await createAnonymousContext().Comments.rawUpdateOne({_id: pending._id}, {$set: {authorIsUnreviewed: true}});
    const ref = `comment:${pending._id}`;
    const [discussion, thread] = await request(comments, [{ref: `post:${post._id}`}, {ref}]);
    expect(discussion.comments).toEqual([]);
    expect(thread.status).toBe("unavailable");
    expect(await request(fetchDocuments, [{ref}])).toEqual([{status: "unavailable"}]);
    expect(await request(links, [{ref}])).toEqual([{status: "unavailable"}]);
  });

  it("continues the body of one reply independently of the discussion page", async () => {
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const body = "An extended argument. ".repeat(2500).trim();
    await createDummyComment(user, {postId: post._id, contents: markdown(body)});
    const [page] = await request(comments, [{ref: `post:${post._id}`, fields: ["body", "excerpt"]}]);
    expect(page.nextCursor).toBeUndefined();
    const [reply] = page.comments;
    expect(reply.excerpt).toEqual(body.slice(0, 500));
    expect(reply.nextCursor).toBeDefined();
    const [tail] = await request(fetchDocuments, [{ref: reply.ref, cursor: reply.nextCursor}]);
    expect(reply.body + tail.body).toBe(body);
  });

  it("rebuilds links from the displayed revision even if the author has a newer draft", async () => {
    const user = await createDummyUser();
    const context = createAnonymousContext();
    const target = await createDummyPost(user);
    const source = await createDummyPost(user, {contents: markdown(`[read](/posts/${target._id}/target)`)});
    await createDummyRevision({
      user, collectionName: "Posts", documentId: source._id, fieldName: "contents",
      draft: true, version: "1.1.0", editedAt: new Date(Date.now() + 10000),
      ...markdown("An unpublished edit without a link"),
    }, context);
    await context.Posts.rawUpdateOne({_id: source._id}, {$set: {pingbacks: {}}});
    await recomputePingbacks("Posts", context.forumType);
    const targetRef = `post:${target._id}`;
    const [incoming] = await request(links, [{ref: targetRef, direction: "inbound"}]);
    expect(incoming.links).toEqual([{sourceRef: `post:${source._id}`, targetRef}]);
  }, 30000);

  it("preserves all 30 sources of a shared citation in both directions", async () => {
    const user = await createDummyUser();
    const host = await createDummyPost(user);
    const target = await createDummyPost(user);
    const targetRef = `post:${target._id}`;
    const urls = [
      `/posts/${target._id}/example`, `/api/post/${target._id}`,
      `/posts/slug/${target.slug}`, `/api/post/${target.slug}`,
    ];
    const sources = [];
    for (let i = 0; i < 30; i++) {
      const url = urls[i % urls.length];
      const comment = await createDummyComment(user, {postId: host._id, contents: markdown(`[Source ${i}](${url})`)});
      sources.push({ref: `comment:${comment._id}`});
    }
    const results = await request(links, sources);
    const edges = sources.map(({ref}) => ({sourceRef: ref, targetRef}));
    expect(results).toEqual(edges.map(edge => ({status: "ok", ref: edge.sourceRef, links: [edge]})));
    const context = createAnonymousContext();
    await context.Comments.rawUpdateOne({_id: sources[0].ref.slice("comment:".length)}, {$set: {pingbacks: {}}});
    await recomputePingbacks("Comments", context.forumType);
    const stale = await createDummyComment(user, {postId: host._id});
    await context.Comments.rawUpdateOne({_id: stale._id}, {$set: {pingbacks: {Posts: [target._id]}}});
    const [incoming] = await request(links, [{ref: targetRef, direction: "inbound", limit: 50}]);
    expect(incoming.links).toHaveLength(30);
    expect(incoming.links).toEqual(expect.arrayContaining(edges));
  }, 30000);

  it("distinguishes a citation of a comment from a citation of its host post, and checks both ends", async () => {
    const user = await createDummyUser();
    const {Comments, Posts} = createAnonymousContext();
    const targetPost = await createDummyPost(user);
    const target = await createDummyComment(user, {postId: targetPost._id});
    const sourcePost = await createDummyPost(user);
    const host = `https://www.lesswrong.com/posts/${targetPost._id}/test`;
    const source = await createDummyComment(user, {postId: sourcePost._id, contents: markdown(
      `[via query](${host}?commentId=${target._id}) [again](${host}#${target._id}) [the post](${host}#section) ` +
      `[wrong parent](/posts/${sourcePost._id}/other/comment/${target._id}) [offsite](https://example.com/)`,
    )});
    const citing = await createDummyPost(user, {contents: markdown(`[source](${host}/comment/${target._id})`)});
    const onlyPost = await createDummyComment(user, {postId: sourcePost._id, contents: markdown(`[post](${host})`)});
    await Posts.rawUpdateOne({_id: citing._id}, {$set: {baseScore: -9}});
    await Comments.rawUpdateOne({_id: source._id}, {$set: {baseScore: -10}});
    const ref = `comment:${source._id}`, targetRef = `comment:${target._id}`, hostRef = `post:${targetPost._id}`;
    const reverse = {ref: targetRef, direction: "inbound", limit: 1};
    const [out, incoming, toHost, other] = await request(links, [
      {ref, limit: 1}, reverse, {ref: hostRef, direction: "inbound"}, {ref: `post:${citing._id}`},
    ]);
    expect(out.links).toEqual([{sourceRef: ref, targetRef}]);
    expect(incoming.links).toEqual([{sourceRef: `post:${citing._id}`, targetRef}]);
    expect(other.links).toEqual(incoming.links);
    expect(toHost.links).toHaveLength(2);
    expect(toHost.links).toEqual(expect.arrayContaining([
      {sourceRef: ref, targetRef: hostRef}, {sourceRef: `comment:${onlyPost._id}`, targetRef: hostRef},
    ]));
    const [more, next, mismatch] = await request(links, [
      {ref, cursor: out.nextCursor}, {...reverse, cursor: incoming.nextCursor},
      {ref: hostRef, cursor: out.nextCursor},
    ]);
    expect(more.links).toEqual([{sourceRef: ref, targetRef: hostRef}]);
    expect(more.nextCursor).toBeUndefined();
    expect(next.links).toEqual(out.links);
    expect(next.nextCursor).toBeUndefined();
    expect(mismatch.status).toBe("invalid_cursor");
    await Posts.rawUpdateOne({_id: citing._id}, {$set: {unlisted: true}});
    await Comments.rawUpdateOne({_id: source._id}, {$set: {rejected: true}});
    const [noSources, invisible] = await request(links, [reverse, {ref}]);
    expect(noSources.links).toEqual([]);
    expect(invisible.status).toBe("unavailable");
    await Comments.rawUpdateOne({_id: source._id}, {$set: {rejected: false}});
    await Comments.rawUpdateOne({_id: target._id}, {$set: {deleted: true}});
    const [noTarget, deleted] = await request(links, [{ref}, reverse]);
    expect(noTarget.links).toEqual([{sourceRef: ref, targetRef: hostRef}]);
    expect(deleted.status).toBe("unavailable");
  }, 30000);
});
