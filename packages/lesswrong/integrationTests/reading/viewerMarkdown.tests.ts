import "../integrationTestSetup";
import { NextRequest } from "next/server";
import { createDummyComment, createDummyPost, createDummyTag, createDummyUser } from "../utils";
import { hideUnreviewedAuthorCommentsSettings } from "@/lib/instanceSettings";
import { randomId } from "@/lib/random";
import { getSiteUrl } from "@/lib/vulcan-lib/utils";
import { hashLoginToken } from "@/server/loginTokens";
import { createSequence } from "@/server/collections/sequences/mutations";
import { createAdminContext, createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { markdownCollections } from "@/server/reading/viewerCollections";
import { GET as getCollection } from "../../../../app/api/(markdown)/codex/route";
import { GET as getMember } from "../../../../app/api/(markdown)/codex/[slug]/route";
import { middleware } from "../../../../middleware";
import { GET as getPost } from "../../../../app/api/(markdown)/post/[idOrSlug]/route";
import { GET as getComment } from "../../../../app/api/(markdown)/post/[idOrSlug]/comments/[commentId]/route";
import { GET as getComments } from "../../../../app/api/(markdown)/post/[idOrSlug]/comments/route";
import { GET as getSequence } from "../../../../app/api/(markdown)/sequence/[id]/route";
import { GET as getSequencePost } from "../../../../app/api/(markdown)/sequence/[id]/post/[postId]/route";
import { GET as getTag } from "../../../../app/api/(markdown)/tag/[slug]/route";
import { GET as getUser } from "../../../../app/api/(markdown)/user/[slug]/route";

function request(path: string, headers?: Record<string, string>) {
  return new NextRequest("https://www.lesswrong.com" + path, {headers});
}

function commentRequest(idOrSlug: string, commentId: string, query = "") {
  return getComment(request(`/api/post/${idOrSlug}/comments/${commentId}${query}`), {params: Promise.resolve({idOrSlug, commentId})});
}

describe("Viewer Markdown", () => {
  afterEach(() => { jest.restoreAllMocks(); });

  it("negotiates a comment through the post route, validates its actual parent and keeps copy links absolute", async () => {
    const author = await createDummyUser({displayName: "Undisclosed author"});
    const post = await createDummyPost(author);
    const other = await createDummyPost(author);
    const comment = await createDummyComment(author, {
      postId: post._id, contents: {originalContents: {type: "markdown", data: "See [here](/w/example)."}},
    });
    const {Comments, Posts} = createAnonymousContext();
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {hideAuthor: true, hideKarma: true, baseScore: 42, retracted: true}});
    const url = `/posts/${post._id}/example?commentId=${comment._id}`;
    for (const req of [request(url, {accept: "text/markdown"}), request(url + "&format=markdown")]) {
      const response = await middleware(req);
      const rewritten = response.headers.get("x-middleware-rewrite");
      if (!rewritten) throw new Error("Expected Markdown rewrite");
      const next = new NextRequest(rewritten);
      expect(next.nextUrl.pathname).toBe(`/api/post/${post._id}`);
      const result = await getPost(next, {params: Promise.resolve({idOrSlug: post._id})});
      const markdown = await result.text();
      expect(result.status).toBe(200);
      expect(markdown).toContain("[Retracted]");
      expect(markdown).toContain("/api/tag/example");
      expect(markdown).not.toContain(author.slug);
      expect(markdown).not.toContain("Undisclosed author");
      expect(markdown).not.toContain("Karma");
      expect(markdown).not.toContain("Total votes");
    }
    const copy = await (await commentRequest(post.slug, comment._id, "?webLinks=1")).text();
    expect(copy).toContain(`${getSiteUrl("LessWrong")}w/example`);
    expect(copy).not.toContain("/api/");
    expect((await commentRequest(other._id, comment._id)).status).toBe(404);
    expect((await commentRequest(post._id, comment._id, `?commentId=${other._id}`)).status).toBe(400);
    await Posts.rawUpdateOne({_id: post._id}, {$set: {onlyVisibleToLoggedIn: true}});
    expect((await commentRequest(post._id, comment._id, "?webLinks=1")).status).toBe(404);
    expect((await getComments(request("/"), {params: Promise.resolve({idOrSlug: post._id})})).status).toBe(404);
  });

  it("chooses visible karma before limiting, including the grandfathered review boundary", async () => {
    const cutoff = "2020-01-01T00:00:00Z";
    jest.spyOn(hideUnreviewedAuthorCommentsSettings, "get").mockReturnValue(cutoff);
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const postId = post._id;
    const hidden = await createDummyComment(user, {postId});
    const visible = await createDummyComment(user, {postId});
    const recent = await createDummyComment(user, {postId});
    const {Comments} = createAnonymousContext();
    await Comments.rawUpdateOne({_id: hidden._id}, {$set: {hideKarma: true, baseScore: 42}});
    await Comments.rawUpdateOne({_id: visible._id}, {$set: {baseScore: 0, authorIsUnreviewed: true, postedAt: new Date(cutoff)}});
    await Comments.rawUpdateOne({_id: recent._id}, {$set: {baseScore: 99, authorIsUnreviewed: true}});
    const params = Promise.resolve({idOrSlug: postId});
    const list = await (await getComments(request("/?limit=1"), {params})).text();
    expect(list).toContain(visible._id);
    expect(list).toContain("Karma: 0");
    expect(list).not.toContain(hidden._id);
    expect((await commentRequest(postId, recent._id)).status).toBe(404);
    const detail = await (await getPost(request("/?compact=1"), {params})).text();
    expect(detail.indexOf(visible._id)).toBeGreaterThan(0);
    expect(detail.indexOf(hidden._id)).toBeGreaterThan(detail.indexOf(visible._id));
    expect(detail).not.toContain(recent._id);
    expect(detail).not.toContain("Karma: 42");
  });

  it("keeps reaction details optional and suppresses an inaccessible parent reference", async () => {
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const parent = await createDummyComment(user, {postId: post._id});
    const reply = await createDummyComment(user, {postId: post._id, parentCommentId: parent._id});
    const {Comments} = createAnonymousContext();
    const reaction = {userId: user._id, displayName: "Reaction name", reactType: "created", karma: 1};
    const extendedScore = {approvalVoteCount: 3, reacts: {insightful: [reaction]}};
    await Comments.rawUpdateOne({_id: reply._id}, {$set: {extendedScore}});
    const params = Promise.resolve({idOrSlug: post._id});
    const list = await (await getComments(request("/"), {params})).text();
    expect(list).toContain("insightful: 1");
    expect(list).not.toContain("Reaction name");
    const expanded = await (await getComments(request("/?includeReactionUsers=1"), {params})).text();
    expect(expanded).toContain("Reaction name");
    expect(expanded).toContain("Parent comment");
    await Comments.rawUpdateOne({_id: parent._id}, {$set: {draft: true}});
    await Comments.rawUpdateOne({_id: reply._id}, {$set: {hideKarma: true}});
    const single = await (await commentRequest(post._id, reply._id)).text();
    expect(single).toContain(reply._id);
    expect(single).not.toContain("Reaction name");
    expect(single).not.toContain("Approval votes");
    expect(single).not.toContain(parent._id);
  });

  it("keeps viewer draft access separate from link format and hides author identity from lists", async () => {
    const user = await createDummyUser({displayName: "Original writer"});
    const draft = await createDummyPost(user, {draft: true, title: "Private manuscript"});
    const hidden = await createDummyPost(user, {title: "Published anonymously"});
    const {Posts, LoginTokens} = createAnonymousContext();
    const token = randomId();
    await LoginTokens.rawInsert({_id: randomId(), userId: user._id, createdAt: new Date(), hashedToken: hashLoginToken(token), loggedOutAt: null});
    await Posts.rawUpdateOne({_id: hidden._id}, {$set: {hideAuthor: true}});
    const params = Promise.resolve({idOrSlug: draft._id});
    expect((await getPost(request("/?webLinks=1"), {params})).status).toBe(404);
    const copy = await getPost(request("/?webLinks=1", {loginToken: token}), {params});
    expect(copy.headers.get("cache-control")).toContain("no-store");
    const text = await copy.text();
    expect(text).toContain("[Draft]");
    expect(text).toContain("Private manuscript");
    expect(text).not.toContain("/api/");
    const profile = await (await getUser(request("/"), {params: Promise.resolve({slug: user.slug})})).text();
    expect(profile).toContain(user.displayName);
    expect(profile).not.toContain(hidden.title);
    expect(profile).not.toContain(draft.title);
    const body = await (await getPost(request("/"), {params: Promise.resolve({idOrSlug: hidden._id})})).text();
    expect(body).toContain(hidden.title);
    expect(body).not.toContain(user.displayName);
    expect(body).not.toContain(user.slug);
  });

  it("supports historical slugs and wiki-only IDs while protecting comments on inaccessible posts", async () => {
    const user = await createDummyUser({isAdmin: true, displayName: "Public reviewer"});
    const wiki = await createDummyTag(user, {wikiOnly: true, description: {originalContents: {type: "markdown", data: "Wiki body"}}});
    const author = await createDummyUser();
    const published = await createDummyPost(author, {title: "Joint article"});
    const restricted = await createDummyPost(author);
    const wikiReply = await createDummyComment(user, {postId: null, tagId: wiki._id});
    await createDummyComment(user, {postId: restricted._id, contents: {originalContents: {type: "markdown", data: "Restricted note"}}});
    const {Posts, Tags, Users} = createAnonymousContext();
    await Posts.rawUpdateOne({_id: published._id}, {$set: {coauthorUserIds: [user._id]}});
    await Posts.rawUpdateOne({_id: restricted._id}, {$set: {onlyVisibleToLoggedIn: true}});
    await Tags.rawUpdateOne({_id: wiki._id}, {$set: {oldSlugs: ["old-wiki"]}});
    await Users.rawUpdateOne({_id: user._id}, {$set: {oldSlugs: ["old-reviewer"]}});
    for (const slug of [wiki._id, wiki.slug, "old-wiki"]) {
      const body = await (await getTag(request("/"), {params: Promise.resolve({slug})})).text();
      expect(body).toContain("Wiki body");
      expect(body).not.toContain("Posts Tagged");
    }
    const profile = await (await getUser(request("/"), {params: Promise.resolve({slug: "old-reviewer"})})).text();
    expect(profile).toContain("Joint article");
    expect(profile).toContain(`/api/tag/${wiki.slug}`);
    expect(profile).toContain(`commentId=${wikiReply._id}`);
    expect(profile).toContain(author.slug);
    expect(profile).not.toContain("Restricted note");
  });

  it("keeps sequence order and context through the article links", async () => {
    const user = await createDummyUser({isAdmin: true});
    const context = createAdminContext({currentUser: user, forumType: "LessWrong"});
    const sequence = await createSequence({data: {title: "Exercises", draft: false}}, context);
    const id = sequence._id;
    const first = await createDummyPost(user, {title: "First exercise"});
    const second = await createDummyPost(user, {title: "Second exercise"});
    await context.Chapters.rawUpdateOne({sequenceId: id}, {$set: {postIds: [first._id, second._id], number: 1}});
    const page = await (await getSequence(request("/"), {params: Promise.resolve({id})})).text();
    const link = (postId: string) => `/api/sequence/${id}/post/${postId}`;
    expect(page.indexOf(link(first._id))).toBeGreaterThan(0);
    expect(page.indexOf(link(second._id))).toBeGreaterThan(page.indexOf(link(first._id)));
    const article = await (await getSequencePost(request("/"), {params: Promise.resolve({id, postId: first._id})})).text();
    expect(article).toContain(link(second._id));
  });

  it("keeps collection membership separate from general post slugs", async () => {
    const author = await createDummyUser();
    const member = await createDummyPost(author);
    const outsider = await createDummyPost(author);
    const {Books, Collections} = createAnonymousContext();
    const collectionId = markdownCollections.codex.id;
    await Collections.rawInsert({
      _id: collectionId, title: "The Codex", slug: "codex", userId: author._id,
      contents: null, contents_latest: null, gridImageId: null, hideStartReadingButton: null, noindex: false,
      createdAt: new Date(), firstPageLink: `/codex/${member.slug}`,
    });
    await Books.rawInsert({
      collectionId, createdAt: new Date(), number: 1, title: "Book", postIds: [member._id], sequenceIds: [],
      contents: null, contents_latest: null, displaySequencesAsGrid: null, hideProgressBar: null,
      showChapters: null, postedAt: null, subtitle: null, tocTitle: null,
    });
    const page = await (await getCollection(request("/"))).text();
    expect(page).toContain(`/api/codex/${member.slug}`);
    const article = await (await getMember(request("/"), {params: Promise.resolve({slug: member.slug})})).text();
    expect(article).toContain(member.title);
    expect((await getMember(request("/"), {params: Promise.resolve({slug: outsider.slug})})).status).toBe(404);
  });

  it("uses Alignment Forum karma, bylines and discussion counts on the AF host", async () => {
    const author = await createDummyUser({fullName: "Forum member"});
    const post = await createDummyPost(author);
    const comment = await createDummyComment(author, {postId: post._id});
    const {Posts, Comments} = createAnonymousContext();
    await Posts.rawUpdateOne({_id: post._id}, {$set: {af: true, baseScore: 42, afBaseScore: 0, commentCount: 99, afCommentCount: 1}});
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {af: true, baseScore: 42, afBaseScore: -2}});
    const page = await (await getPost(request("/", {host: "www.alignmentforum.org"}), {params: Promise.resolve({idOrSlug: post._id})})).text();
    expect(page).toContain("0 points");
    expect(page).toContain("Forum member");
    expect(page).toContain("Comments: 1");
    expect(page).toContain("Karma: -2");
    expect(page).not.toContain("Karma: 42");
  });

  it("returns only tagged posts when the requested limit exceeds the tag population", async () => {
    const user = await createDummyUser();
    const tag = await createDummyTag(user);
    const {Posts} = createAnonymousContext();
    const posts = await Promise.all(["First member", "Second member", "Unrelated article"].map(title => createDummyPost(user, {title})));
    for (const [index, post] of posts.slice(0, 2).entries()) {
      await Posts.rawUpdateOne({_id: post._id}, {$set: {tagRelevance: {[tag._id]: 2 - index}}});
    }
    const page = await (await getTag(request("/?limit=10"), {params: Promise.resolve({slug: tag.slug})})).text();
    expect(page).toContain("First member");
    expect(page).toContain("Second member");
    expect(page).not.toContain("Unrelated article");
  });
});
