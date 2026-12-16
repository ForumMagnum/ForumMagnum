import "../integrationTestSetup";
import { createDummyComment, createDummyPost, createDummyUser } from "../utils";
import type { KeywordCandidate } from "@/server/search/elastic/ElasticService";
import type ElasticService from "@/server/search/elastic/ElasticService";
import { researchVectorSize } from "@/lib/collections/researchEmbeddings/newSchema";
import { VOYAGE_MODEL } from "@/server/voyage/client";
import { getLlmTools } from "@/server/languageModels/llmTools";
import { buildThreadContext } from "@/server/llmReplies/threadContext";
import { createReadingContext, readComment } from "@/server/reading/documents";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";

const mockKeyword = jest.fn<Promise<KeywordCandidate[]>, Parameters<ElasticService["searchKeyword"]>>();

jest.mock("@/server/search/searchRequest", () => ({
  ...jest.requireActual<object>("@/server/search/searchRequest"),
  getSearchService: () => ({searchKeyword: mockKeyword}),
}));

function mockVector() {
  return [1, ...Array<number>(researchVectorSize - 1).fill(0)];
}

jest.mock("@/server/voyage/client", () => ({
  ...jest.requireActual<object>("@/server/voyage/client"),
  getEmbeddingsFromApi: async () => ({model: VOYAGE_MODEL, embeddings: mockVector()}),
}));

async function promptFor(id: string) {
  const context = createReadingContext("LessWrong");
  const trigger = await readComment(id, context);
  if (!trigger) throw new Error("Missing trigger");
  return (await buildThreadContext(trigger, context)).contextMessage;
}

describe("Model reading", () => {
  afterEach(() => { jest.restoreAllMocks(); });

  it("resolves keyword and semantic hits to the same public references and drops withdrawn results", async () => {
    const {searchLessWrong, semanticSearchLessWrong} = getLlmTools("LessWrong", "search-test");
    const author = await createDummyUser();
    const post = await createDummyPost(author);
    const comment = await createDummyComment(author, {postId: post._id});
    const {Comments, repos} = createAnonymousContext();
    const id = comment._id;
    const revision = comment.contents_latest;
    if (!revision) throw new Error("Expected a current revision");
    await repos.researchEmbeddings.replace("comment", VOYAGE_MODEL, [{id, revision, hash: "fixture", vectors: [mockVector()]}]);
    mockKeyword.mockImplementation(async input => input.types[0] === "comments"
      ? [{id, revision, postedAt: comment.postedAt.getTime(), collection: "Comments", position: [1, id, "Comments"]}]
      : []);
    const options = {toolCallId: "test", messages: []};
    const keyword = async () => JSON.parse(String(await searchLessWrong.execute!({query: "test"}, options)));
    const semantic = async () => JSON.parse(String(await semanticSearchLessWrong.execute!({query: "test", type: "comments"}, options)));
    const page = {status: "ok", hits: [{ref: `comment:${id}`}]};
    expect(await keyword()).toMatchObject([{key: "posts"}, {key: "comments", ...page}, {key: "tags"}, {key: "users"}, {key: "sequences"}]);
    expect(await semantic()).toMatchObject(page);
    await Comments.rawUpdateOne({_id: id}, {$set: {retracted: true}});
    expect((await keyword())[1].hits).toEqual([]);
    expect((await semantic()).hits).toEqual([]);
  });

  it("continues long model tool reads and rechecks access without dispatching arbitrary URLs", async () => {
    const {readLessWrong} = getLlmTools("LessWrong", "test-run");
    const user = await createDummyUser();
    const body = "a".repeat(44999) + "🐈" + "b".repeat(20000);
    const post = await createDummyPost(user, {contents: {originalContents: {type: "markdown", data: body}}});
    const comment = await createDummyComment(user, {postId: post._id});
    const options = {toolCallId: "test", messages: []};
    const ref = `post:${post._id}`;
    const first = JSON.parse(String(await readLessWrong.execute!({ref}, options)));
    expect(first.nextCursor).toEqual(expect.any(String));
    const second = JSON.parse(String(await readLessWrong.execute!({ref, cursor: first.nextCursor}, options)));
    expect(first.body + second.body).toEqual(body);
    const url = `/api/post/${post._id}/comments`;
    const discussion = JSON.parse(String(await readLessWrong.execute!({url}, options)));
    expect(discussion.comments).toMatchObject([{ref: `comment:${comment._id}`, excerpt: "This is a test comment"}]);
    const fromLink = await readLessWrong.execute!({url: `/posts/${post._id}/example#${comment._id}`}, options);
    expect(JSON.parse(String(fromLink)).ref).toBe(`comment:${comment._id}`);
    await createAnonymousContext().Posts.rawUpdateOne({_id: post._id}, {$set: {unlisted: true}});
    for (const input of [{ref, cursor: first.nextCursor}, {url}, {url: "/api/editPost"}, {url: "https://example.org/posts/id"}]) {
      const result = await readLessWrong.execute!(input, options);
      expect(JSON.parse(String(result))).toEqual({status: "unavailable"});
    }
  });

  it("uses public credit, scores and Markdown before the first tool call, stopping at an unavailable parent", async () => {
    const author = await createDummyUser({displayName: "Private pseudonym"});
    const editor = await createDummyUser({displayName: "Visible editor"});
    const post = await createDummyPost(author);
    const postId = post._id;
    const parent = await createDummyComment(editor, {postId, contents: {originalContents: {type: "markdown", data: "A **real** question"}}});
    const trigger = await createDummyComment(author, {postId, parentCommentId: parent._id});
    const {Posts, Comments} = createAnonymousContext();
    await Posts.rawUpdateOne({_id: postId}, {$set: {hideAuthor: true}});
    await Comments.rawUpdateOne({_id: trigger._id}, {$set: {hideAuthor: true, hideKarma: true, baseScore: 42}});
    await Comments.rawUpdateOne({_id: parent._id}, {$set: {baseScore: 0}});
    const prompt = await promptFor(trigger._id);
    expect(prompt).not.toContain(author.displayName);
    expect(prompt).not.toContain(author.slug);
    expect(prompt).not.toContain("42 karma");
    expect(prompt.match(/0 karma/g)).toHaveLength(1);
    expect(prompt).toContain("Visible editor");
    expect(prompt).toContain("A **real** question");
    expect(prompt).toContain("the comment that mentioned you");
    await Comments.rawUpdateOne({_id: parent._id}, {$set: {retracted: true}});
    await Posts.rawUpdateOne({_id: postId}, {$set: {hideAuthor: false, coauthorUserIds: [editor._id]}});
    const next = await promptFor(trigger._id);
    expect(next).toContain("By Private pseudonym, Visible editor");
    expect(next).toContain("[comment not publicly visible]");
    expect(next).not.toContain("A **real** question");
    expect(next).not.toContain("karma");
  });
});
