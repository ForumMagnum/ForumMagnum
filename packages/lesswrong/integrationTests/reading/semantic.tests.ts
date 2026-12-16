import "../integrationTestSetup";
import { NextRequest } from "next/server";
import { createDummyComment, createDummyPost, createDummyTag, createDummyUser } from "../utils";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { indexResearchDocuments } from "@/server/search/researchEmbeddings";
import type { WritingPopulation } from "@/lib/search/searchFilters";
import { researchVectorSize } from "@/lib/collections/researchEmbeddings/newSchema";
import { VOYAGE_MODEL } from "@/server/voyage/client";
import { POST as search } from "../../../../app/api/v1/search/route";

function mockVector(x: number, y: number) {
  return [x, y, ...Array<number>(researchVectorSize - 2).fill(0)];
}

jest.mock("@/server/voyage/client", () => ({
  ...jest.requireActual<object>("@/server/voyage/client"),
  getEmbeddingsFromApi: async (input: string | Record<string, string>) => ({
    model: VOYAGE_MODEL,
    embeddings: typeof input === "string" ? mockVector(1, 0) : Object.fromEntries(
      Object.entries(input).map(([key, text]) => [key, text.includes("oversight") ? mockVector(1, 1) : mockVector(0, 1)])
    ),
  }),
}));

async function query(items: unknown[]) {
  const request = new NextRequest("https://www.lesswrong.com/api/v1/search?agent=integration", {
    method: "POST", body: JSON.stringify(items),
  });
  return (await search(request)).json();
}

describe("Public research similarity search", () => {
  it("filters the population before ranking, groups chunks before paging and sorts only the selected sources", async () => {
    const [missing] = await query([{query: "missing index", mode: "semantic"}]);
    expect(missing.status).toBe("unavailable");
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const older = await createDummyComment(user, {postId: post._id});
    const best = await createDummyComment(user, {postId: post._id, contents: {
      originalContents: {type: "markdown", data: "Paragraph about trust. ".repeat(180) + "\n\nAfter oversight ends."},
    }});
    const newer = await createDummyComment(user, {postId: post._id});
    const {Comments, repos, ResearchEmbeddings} = createAnonymousContext();
    await Comments.rawUpdateOne({_id: older._id}, {$set: {postedAt: new Date("2012-01-01"), baseScore: -10}});
    await Comments.rawUpdateOne({_id: best._id}, {$set: {postedAt: new Date("2014-01-01"), baseScore: 2}});
    const firstRef = `comment:${older._id}`;
    const bestRef = `comment:${best._id}`;
    expect(await indexResearchDocuments("comment", [older._id, best._id])).toMatchObject({written: 2});
    expect(await indexResearchDocuments("comment", [best._id])).toMatchObject({documents: 0});
    expect((await ResearchEmbeddings.find({revisionId: best.contents_latest}).fetch()).length).toBeGreaterThan(1);
    if (!newer.contents_latest) throw new Error("Expected a current revision");
    expect(await repos.researchEmbeddings.replace("comment", VOYAGE_MODEL, [{
      id: newer._id, revision: newer.contents_latest, hash: "fixture", vectors: Array(1001).fill(mockVector(1, 0)),
    }])).toBe(1);
    const item = {mode: "semantic", query: "What if we stop supervising?", authors: [`user:${user._id}`],
      publishedBefore: "2018-01-01", topK: 2, limit: 1};
    const [ranked, oldest, selected, all, above] = await query([
      item, {...item, sort: "oldest"}, {...item, sort: "oldest", topK: 1},
      {...item, publishedBefore: undefined, fields: ["ref"], limit: 10},
      {...item, karmaAbove: -10, fields: ["ref", "karma"], limit: 2},
    ]);
    expect(ranked).toMatchObject({status: "ok", mode: "semantic", coverage: "top_k", hits: [
      {ref: bestRef, match: {method: "semantic", excerpt: expect.stringContaining("oversight")}},
    ]});
    expect(oldest.hits[0]).toMatchObject({ref: firstRef, karma: -10});
    expect(selected.hits[0].ref).toBe(bestRef);
    expect(all.hits).toEqual([{ref: `comment:${newer._id}`}, {ref: bestRef}]);
    expect(above.hits).toEqual([{ref: bestRef, karma: 2}]);
    const [next, invalid] = await query([
      {...item, cursor: ranked.nextCursor, fields: ["ref"], limit: 2},
      {...item, cursor: ranked.nextCursor, sort: "oldest"},
    ]);
    expect(next.hits).toEqual([{ref: firstRef}]);
    expect(next.nextCursor).toBeUndefined();
    expect(invalid.status).toBe("invalid_cursor");

    // An unrestricted search must walk past all 1,001 chunks, including when
    // their source becomes private or its revision changes after indexing.
    const broad: WritingPopulation = {
      types: ["posts", "comments"], filters: {}, hideUnreviewedSince: null, karmaField: "baseScore",
    };
    const nearest = await repos.researchEmbeddings.nearest(broad, VOYAGE_MODEL, mockVector(1, 0), 3);
    expect(nearest.map(hit => hit.ref)).toEqual([`comment:${newer._id}`, bestRef, firstRef]);
    expect(nearest[0].chunk).toBe(0);
    const first = await repos.researchEmbeddings.nearest(broad, VOYAGE_MODEL, mockVector(1, 0), 1);
    expect(first).toEqual(nearest.slice(0, 1));
    const unrestricted = {mode: "semantic", query: item.query, fields: ["ref"]};
    await Comments.rawUpdateOne({_id: newer._id}, {$set: {retracted: true}});
    const visible = await repos.researchEmbeddings.nearest(broad, VOYAGE_MODEL, mockVector(1, 0), 2);
    expect(visible).toEqual(nearest.slice(1));
    const [withdrawn] = await query([unrestricted]);
    expect(withdrawn.hits).toEqual([{ref: bestRef}, {ref: firstRef}]);
    await Comments.rawUpdateOne({_id: newer._id}, {$set: {retracted: false, contents_latest: null}});
    const [changed] = await query([{...unrestricted, types: ["comments"]}]);
    expect(changed.hits).toEqual(withdrawn.hits);

    await Comments.rawUpdateOne({_id: best._id}, {$set: {hideAuthor: true}});
    const [hidden] = await query([item]);
    expect(hidden.hits[0].ref).toBe(firstRef);
  }, 30000);

  it("seeds similarity only from current visible vectors and excludes the source before paging", async () => {
    const author = await createDummyUser();
    const post = await createDummyPost(author);
    const first = await createDummyComment(author, {postId: post._id});
    const second = await createDummyComment(author, {postId: post._id});
    const {Comments, Posts, repos} = createAnonymousContext();
    if (!post.contents_latest || !first.contents_latest || !second.contents_latest) throw new Error("Expected revisions");
    await repos.researchEmbeddings.replace("post", VOYAGE_MODEL, [{
      id: post._id, revision: post.contents_latest, hash: "seed", vectors: [mockVector(1, 0), mockVector(0, 1), mockVector(0, 1)],
    }]);
    await repos.researchEmbeddings.replace("comment", VOYAGE_MODEL, [
      {id: first._id, revision: first.contents_latest, hash: "first", vectors: [mockVector(0, 1)]},
      {id: second._id, revision: second.contents_latest, hash: "second", vectors: [mockVector(1, 0)]},
    ]);
    const seed = {seedRef: `post:${post._id}`, fields: ["ref"], limit: 1, authors: [`user:${author._id}`]};
    const [page, ...invalid] = await query([
      seed, {...seed, query: "also text"}, {...seed, mode: "hybrid"}, {...seed, mode: "keyword"},
      {...seed, result: "counts"}, {...seed, types: ["users"]},
    ]);
    expect(page).toMatchObject({mode: "semantic", coverage: "top_k", hits: [{ref: `comment:${first._id}`}]});
    for (const result of invalid) expect(result.status).toBe("invalid");
    const [next, changed, limited] = await query([
      {...seed, cursor: page.nextCursor, seedRef: `/posts/${post._id}`},
      {...seed, cursor: page.nextCursor, seedRef: `comment:${first._id}`}, {...seed, topK: 1},
    ]);
    expect(next.hits).toEqual([{ref: `comment:${second._id}`}]);
    expect(next.nextCursor).toBeUndefined();
    expect(changed.status).toBe("invalid_cursor");
    expect(limited.hits).toEqual(page.hits);
    expect(limited.nextCursor).toBeUndefined();

    await Posts.rawUpdateOne({_id: post._id}, {$set: {contents_latest: null}});
    await Comments.rawUpdateOne({_id: first._id}, {$set: {retracted: true}});
    const withdrawn = await query([seed, {seedRef: `comment:${first._id}`}, {seedRef: "post:absent"}]);
    for (const result of withdrawn) expect(result).toEqual({status: "unavailable"});
  }, 30000);

  it("matches positive post tags on replies and uses only the direct tag on wiki comments", async () => {
    const user = await createDummyUser({isAdmin: true});
    const a = await createDummyTag(user, {name: "First subject"});
    const b = await createDummyTag(user, {name: "Second subject"});
    const post = await createDummyPost(user);
    const other = await createDummyPost(user);
    const reply = await createDummyComment(user, {postId: post._id});
    const direct = await createDummyComment(user, {postId: null, tagId: a._id});
    const {Posts, Tags, Comments} = createAnonymousContext();
    await Posts.rawUpdateOne({_id: post._id}, {$set: {tagRelevance: {[a._id]: 1, [b._id]: 2}}});
    await Posts.rawUpdateOne({_id: other._id}, {$set: {tagRelevance: {[a._id]: 0, [b._id]: -1}}});
    expect(await indexResearchDocuments("post", [post._id, other._id])).toMatchObject({written: 2});
    expect(await indexResearchDocuments("comment", [reply._id, direct._id])).toMatchObject({written: 2});

    const first = `tag:${a._id}`;
    const second = `tag:${b._id}`;
    const item = {mode: "semantic", query: "subjects", tags: [first, second], fields: ["ref"]};
    const [any, all, duplicate, justSecond] = await query([
      item, {...item, tagMatch: "all"}, {...item, tags: [first, first], tagMatch: "all"}, {...item, tags: [second]},
    ]);
    const inherited = [{ref: `comment:${reply._id}`}, {ref: `post:${post._id}`}];
    expect(all.hits).toEqual(inherited);
    expect(justSecond.hits).toEqual(inherited);
    expect(any.hits).toHaveLength(3);
    expect(any.hits).toEqual(expect.arrayContaining([...inherited, {ref: `comment:${direct._id}`}]));
    expect(duplicate.hits).toEqual(any.hits);
    // With both references present, the direct tag still takes precedence.
    await Comments.rawUpdateOne({_id: direct._id}, {$set: {postId: post._id}});
    const [explicit] = await query([{...item, tags: [second]}]);
    expect(explicit.hits).toEqual(inherited);
    await Tags.rawUpdateOne({_id: a._id}, {$set: {isPlaceholderPage: true}});
    const [unavailable] = await query([item]);
    expect(unavailable.status).toBe("unavailable");
  });
});
