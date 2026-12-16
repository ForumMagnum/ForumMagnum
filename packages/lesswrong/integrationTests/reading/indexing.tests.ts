import "../integrationTestSetup";
import { NextRequest } from "next/server";
import { createDummyComment, createDummyPost, createDummyRevision, createDummyUser } from "../utils";
import { researchVectorSize } from "@/lib/collections/researchEmbeddings/newSchema";
import { createAdminContext, createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { approveUnreviewedSubmissions } from "@/server/callbacks/userCallbackFunctions";
import { updatePost } from "@/server/collections/posts/mutations";
import { updateComment } from "@/server/collections/comments/mutations";
import { checkScheduledPosts } from "@/server/posts/cron";
import { waitForBackgroundTasks } from "@/server/utils/backgroundTask";
import { backfillResearchEmbeddings, indexResearchDocuments } from "@/server/search/researchEmbeddings";
import { VOYAGE_MODEL } from "@/server/voyage/client";
import { POST as fetchDocuments } from "../../../../app/api/v1/fetch/route";
import { POST as search } from "../../../../app/api/v1/search/route";

jest.mock("@/server/collections/automatedContentEvaluations/helpers", () => ({
  ...jest.requireActual<object>("@/server/collections/automatedContentEvaluations/helpers"),
  createAutomatedContentEvaluation: jest.fn(),
}));

const mockInputs: string[] = [];
jest.mock("@/server/voyage/client", () => ({
  ...jest.requireActual<object>("@/server/voyage/client"),
  getEmbeddingsFromApi: async (input: string | Record<string, string>) => {
    const vector = Array<number>(researchVectorSize).fill(1);
    if (typeof input === "string") return {model: VOYAGE_MODEL, embeddings: vector};
    mockInputs.push(...Object.values(input));
    return {model: VOYAGE_MODEL, embeddings: Object.fromEntries(Object.keys(input).map(key => [key, vector]))};
  },
}));

function markdown(data: string) {
  return {originalContents: {type: "markdown", data}} as const;
}

async function searchAuthor(user: DbUser) {
  const req = new NextRequest("https://www.lesswrong.com/api/v1/search?agent=indexing", {
    method: "POST", body: JSON.stringify([{
      query: "evidence", mode: "semantic", authors: [`user:${user._id}`], fields: ["ref"],
    }]),
  });
  const [page] = await (await search(req)).json();
  expect(page.status).toBe("ok");
  return page.hits;
}

describe("Research embedding lifecycle", () => {
  const originalIndexing = process.env.ENABLE_RESEARCH_INDEXING;
  beforeEach(() => {
    mockInputs.length = 0;
    process.env.ENABLE_RESEARCH_INDEXING = "false";
  });
  afterEach(() => {
    if (originalIndexing === undefined) delete process.env.ENABLE_RESEARCH_INDEXING;
    else process.env.ENABLE_RESEARCH_INDEXING = originalIndexing;
  });

  it("uses the same missing-work query for dry runs, bounded fills and repairs, including old comments", async () => {
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const comment = await createDummyComment(user, {postId: post._id, contents: markdown("An older observation")});
    const {Comments, ResearchEmbeddings} = createAnonymousContext();
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {postedAt: new Date("2008-01-01")}});
    await createDummyComment(user, {postId: post._id, contents: markdown("Recent evidence")});
    expect(await backfillResearchEmbeddings("comment")).toMatchObject({documents: 2, chunks: 2, written: 0});
    expect(mockInputs).toHaveLength(0);
    expect(await backfillResearchEmbeddings("comment", {dryRun: false, limit: 1})).toMatchObject({written: 1});
    expect(await backfillResearchEmbeddings("comment", {dryRun: false})).toMatchObject({written: 1});
    expect(mockInputs.sort()).toEqual(["An older observation", "Recent evidence"]);
    expect(await backfillResearchEmbeddings("comment", {dryRun: false})).toMatchObject({documents: 0});
    await ResearchEmbeddings.rawUpdateOne({revisionId: comment.contents_latest}, {$set: {model: "obsolete"}});
    expect(await backfillResearchEmbeddings("comment", {dryRun: false})).toMatchObject({written: 1, chunks: 1});
    expect(mockInputs[2]).toBe("An older observation");
  });

  it("fills two batches without repeating inputs, and leaves the next post for a resumed run", async () => {
    const user = await createDummyUser();
    // Tests in this file share a database. Finish pre-existing work first.
    await backfillResearchEmbeddings("post", {dryRun: false});
    mockInputs.length = 0;
    const expected = [];
    for (let i = 0; i < 66; i++) {
      const text = `Observation ${i}`;
      expected.push(text);
      await createDummyPost(user, {contents: markdown(text)});
    }
    await expect(backfillResearchEmbeddings("post", {concurrency: 0})).rejects.toThrow("concurrency");
    const first = await backfillResearchEmbeddings("post", {dryRun: false, limit: 65, concurrency: 2});
    expect(first).toMatchObject({documents: 65, chunks: 65, written: 65});
    expect(await backfillResearchEmbeddings("post", {dryRun: false})).toMatchObject({documents: 1, written: 1});
    expect(mockInputs.sort()).toEqual(expected.sort());
    expect(await backfillResearchEmbeddings("post")).toMatchObject({documents: 0});
  });

  it("embeds submitted text once and applies author review and rejection at search time", async () => {
    const moderator = await createDummyUser({isAdmin: true});
    const publicHost = await createDummyPost(moderator);
    process.env.ENABLE_RESEARCH_INDEXING = "true";
    const context = createAdminContext({currentUser: moderator, forumType: "LessWrong"});
    const user = await createDummyUser({reviewedByUserId: null});
    const post = await createDummyPost(user, {contents: markdown("Submitted post")});
    const comment = await createDummyComment(user, {postId: publicHost._id, contents: markdown("Submitted comment")});
    await waitForBackgroundTasks();
    expect(post.authorIsUnreviewed).toBe(true);
    expect(comment.authorIsUnreviewed).toBe(true);
    expect(mockInputs.sort()).toEqual(["Submitted comment", "Submitted post"]);
    expect(await searchAuthor(user)).toEqual([]);
    await approveUnreviewedSubmissions(user._id, context);
    await waitForBackgroundTasks();
    expect(await searchAuthor(user)).toEqual([{ref: `comment:${comment._id}`}, {ref: `post:${post._id}`}]);
    await context.Comments.rawUpdateOne({_id: comment._id}, {$set: {rejected: true}});
    expect(await searchAuthor(user)).toEqual([{ref: `post:${post._id}`}]);
    await context.Posts.rawUpdateOne({_id: post._id}, {$set: {rejected: true}});
    expect(await searchAuthor(user)).toEqual([]);
    expect(mockInputs).toHaveLength(2);
  });

  it("waits for approval when a first submission still points to a draft revision", async () => {
    const moderator = await createDummyUser({isAdmin: true});
    const context = createAdminContext({currentUser: moderator, forumType: "LessWrong"});
    const user = await createDummyUser({reviewedByUserId: null});
    process.env.ENABLE_RESEARCH_INDEXING = "true";
    const post = await createDummyPost(user, {draft: true, contents: markdown("First submission")});
    const submitted = await updatePost({selector: {_id: post._id}, data: {draft: false}}, context);
    await waitForBackgroundTasks();
    expect(submitted.authorIsUnreviewed).toBe(true);
    expect(submitted.contents_latest).toBe(post.contents_latest);
    expect(mockInputs).toEqual([]);
    await approveUnreviewedSubmissions(user._id, context);
    await waitForBackgroundTasks();
    expect(mockInputs).toEqual(["First submission"]);
    expect(await searchAuthor(user)).toEqual([{ref: `post:${post._id}`}]);
  });

  it("skips drafts and publishes the same revision without requiring a text edit", async () => {
    process.env.ENABLE_RESEARCH_INDEXING = "true";
    const user = await createDummyUser({isAdmin: true});
    const context = createAdminContext({currentUser: user, forumType: "LessWrong"});
    const post = await createDummyPost(user, {draft: true, contents: markdown("Private manuscript")});
    const comment = await createDummyComment(user, {postId: post._id, draft: true, contents: markdown("Private reply")});
    await waitForBackgroundTasks();
    expect((await indexResearchDocuments("post", [post._id])).documents).toBe(0);
    expect((await indexResearchDocuments("comment", [comment._id])).documents).toBe(0);
    expect(mockInputs).toEqual([]);
    const published = await updatePost({selector: {_id: post._id}, data: {draft: false}}, context);
    await waitForBackgroundTasks();
    expect(published.contents_latest).toBe(post.contents_latest);
    expect(mockInputs).toEqual(["Private manuscript"]);
    await updateComment({selector: {_id: comment._id}, data: {draft: false}}, context);
    await waitForBackgroundTasks();
    expect(mockInputs).toEqual(["Private manuscript", "Private reply"]);
  });

  it("keeps an established-accounts-only post and its comments out of provider calls and guest reads", async () => {
    const user = await createDummyUser({isAdmin: true});
    const post = await createDummyPost(user, {onlyVisibleToEstablishedAccounts: true});
    const comment = await createDummyComment(user, {postId: post._id});
    expect((await indexResearchDocuments("post", [post._id])).documents).toBe(0);
    expect((await indexResearchDocuments("comment", [comment._id])).documents).toBe(0);
    expect(mockInputs).toEqual([]);
    const request = new NextRequest("https://www.lesswrong.com/api/v1/fetch?agent=indexing", {
      method: "POST", body: JSON.stringify([{ref: `post:${post._id}`}, {ref: `comment:${comment._id}`}]),
    });
    expect(await (await fetchDocuments(request)).json()).toEqual([{status: "unavailable"}, {status: "unavailable"}]);
  });

  it("marks a textless revision as processed without calling Voyage or matching it", async () => {
    const user = await createDummyUser();
    const post = await createDummyPost(user, {contents: {originalContents: {type: "html", data: "<p><br></p>"}}});
    expect(await indexResearchDocuments("post", [post._id])).toMatchObject({written: 1, chunks: 0});
    expect(await indexResearchDocuments("post", [post._id])).toMatchObject({documents: 0});
    expect(mockInputs).toEqual([]);
    const other = await createDummyPost(await createDummyUser());
    await indexResearchDocuments("post", [other._id]);
    expect(await searchAuthor(user)).toEqual([]);
  });

  it("indexes scheduled posts when the scheduler releases them", async () => {
    const user = await createDummyUser();
    const post = await createDummyPost(user, {contents: markdown("Scheduled publication")});
    await createAnonymousContext().Posts.rawUpdateOne({_id: post._id}, {$set: {isFuture: true}});
    expect((await indexResearchDocuments("post", [post._id])).documents).toBe(0);
    process.env.ENABLE_RESEARCH_INDEXING = "true";
    await checkScheduledPosts();
    await waitForBackgroundTasks();
    expect(mockInputs).toEqual(["Scheduled publication"]);
  });

  it("reuses identical text, prevents stale writes and never sends an unpublished revision", async () => {
    const user = await createDummyUser();
    const context = createAnonymousContext();
    const post = await createDummyPost(user, {contents: markdown("Original text")});
    if (!post.contents_latest) throw new Error("Expected a submitted revision");
    const ref = `post:${post._id}`;
    expect(await indexResearchDocuments("post", [post._id])).toMatchObject({written: 1});
    const fields = {user, collectionName: "Posts", documentId: post._id, fieldName: "contents"} as const;
    const same = await createDummyRevision({...fields, version: "2.0.0", draft: false, ...markdown("Original text")}, context);
    await context.Posts.rawUpdateOne({_id: post._id}, {$set: {contents_latest: same._id}});
    expect(await indexResearchDocuments("post", [post._id])).toMatchObject({written: 1, reused: 1, chunks: 0});
    const other = await createDummyPost(user, {contents: markdown("Other text")});
    if (!other.contents_latest) throw new Error("Expected another submitted revision");
    expect(await context.repos.researchEmbeddings.replace("post", VOYAGE_MODEL, [
      {id: post._id, revision: post.contents_latest, hash: "old", vectors: []},
      {id: other._id, revision: other.contents_latest, hash: "other", vectors: [Array<number>(researchVectorSize).fill(1)]},
    ])).toBe(1);
    expect(await context.ResearchEmbeddings.findOne({sourceRef: `post:${other._id}`})).toMatchObject({revisionId: other.contents_latest});
    expect(await context.ResearchEmbeddings.findOne({sourceRef: ref})).toMatchObject({revisionId: same._id});
    const privateEdit = await createDummyRevision({...fields, version: "2.1.0", draft: true, ...markdown("Unpublished edit")}, context);
    await context.Posts.rawUpdateOne({_id: post._id}, {$set: {contents_latest: privateEdit._id}});
    expect(await indexResearchDocuments("post", [post._id])).toMatchObject({documents: 0});
    expect(mockInputs).toEqual(["Original text"]);
    const changed = await createDummyRevision({...fields, version: "3.0.0", draft: false, ...markdown("New text")}, context);
    await context.Posts.rawUpdateOne({_id: post._id}, {$set: {contents_latest: changed._id}});
    expect(await indexResearchDocuments("post", [post._id])).toMatchObject({written: 1, reused: 0});
    expect(mockInputs).toEqual(["Original text", "New text"]);
    expect(await context.ResearchEmbeddings.find({sourceRef: ref}).fetch()).toMatchObject([{revisionId: changed._id}]);
  });
});
