import "../integrationTestSetup";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { promisify } from "node:util";
import { Client } from "@elastic/elasticsearch";
import { NextRequest } from "next/server";
import { defaultSearchOptions } from "@/lib/search/NativeSearchClient";
import { hideUnreviewedAuthorCommentsSettings } from "@/lib/instanceSettings";
import { sharedSettings } from "@/server/settings/sharedSettings";
import { createDummyComment, createDummyPost, createDummyTag, createDummyUser } from "../utils";
import { createSequence } from "@/server/collections/sequences/mutations";
import { updateComment } from "@/server/collections/comments/mutations";
import { createAdminContext, createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { getSqlClient } from "@/server/sql/sqlClient";
import ElasticClient from "@/server/search/elastic/ElasticClient";
import ElasticService from "@/server/search/elastic/ElasticService";
import ElasticExporter from "@/server/search/elastic/ElasticExporter";
import { indexResearchDocuments } from "@/server/search/researchEmbeddings";
import { researchVectorSize } from "@/lib/collections/researchEmbeddings/newSchema";
import { GET as siteSearch } from "../../../../app/api/search/route";
import { POST as search } from "../../../../app/api/v1/search/route";
import { POST as getComments } from "../../../../app/api/v1/get_comments/route";
import { POST as getLinks } from "../../../../app/api/v1/get_links/route";
import { POST as fetchDocuments } from "../../../../app/api/v1/fetch/route";

jest.mock("@/server/voyage/client", () => ({
  ...jest.requireActual<object>("@/server/voyage/client"),
  getEmbeddingsFromApi: async (input: string | Record<string, string>) => {
    if (input === "simulated timeout") throw Object.assign(new Error("Timeout"), {name: "TimeoutError"});
    const vector = Array<number>(researchVectorSize).fill(1);
    return {model: "fixture", embeddings: typeof input === "string" ? vector : {"0": vector}};
  },
  VOYAGE_MODEL: "fixture",
}));

let mockSearchService: ElasticService;
jest.mock("@/server/search/searchRequest", () => ({getSearchService: () => mockSearchService}));

const port = process.env.TEST_RESEARCH_ELASTIC_PORT;
const withElastic = port ? describe : describe.skip;

function request(items: unknown[], host = "www.lesswrong.com") {
  return new NextRequest(`https://${host}/api/v1/search?agent=integration`, {
    method: "POST", headers: {host}, body: JSON.stringify(items),
  });
}

withElastic("Research search with a disposable local Elasticsearch node", () => {
  let client: Client;
  let exporter: ElasticExporter;
  const created: string[] = [];
  beforeAll(async () => {
    if (!port || !/^\d{1,5}$/.test(port)) throw new Error("Expected a local Elasticsearch test port");
    client = new Client({node: `http://127.0.0.1:${port}`});
    const collections = ["Posts", "Comments", "Users", "Tags", "Sequences"] as const;
    for (const name of collections) {
      if (await client.indices.exists({index: name.toLowerCase()})) throw new Error("Use an empty disposable Elasticsearch node");
    }
    const elastic = new ElasticClient(client);
    exporter = new ElasticExporter(elastic);
    mockSearchService = new ElasticService(elastic);
    for (const name of collections) {
      await exporter.configureIndex(name);
      const index = await client.indices.getAlias({name: name.toLowerCase()});
      created.push(...Object.keys(index));
    }
  }, 30000);

  afterEach(() => { jest.restoreAllMocks(); });

  afterAll(async () => {
    if (created.length) await client.indices.delete({index: created});
    await client?.close();
  });

  it("discovers public names and titles, rejects mixed modes and rechecks stale matches", async () => {
    const user = await createDummyUser({isAdmin: true});
    const db = createAdminContext({currentUser: user, forumType: "LessWrong"});
    const title = "Directory fixture";
    await db.Users.rawUpdateOne({_id: user._id}, {$set: {displayName: title}});
    const tag = await createDummyTag(user, {name: title, wikiOnly: true});
    const sequence = await createSequence({data: {title}}, db);
    await exporter.updateDocument("Users", user._id);
    await exporter.updateDocument("Tags", tag._id);
    await exporter.updateDocument("Sequences", sequence._id);
    await client.indices.refresh({index: ["users", "tags", "sequences"]});
    const item = {types: ["users", "tags", "sequences"], query: '"directory fixture"', fields: ["ref"]};
    const [all, first, ...invalid] = await (await search(request([
      item, {...item, limit: 1}, {...item, types: ["posts", "users"]}, {...item, mode: "semantic"},
      {...item, topK: 100}, {...item, authors: [title]}, {...item, query: undefined}, {...item, sort: "karma"},
    ]))).json();
    expect(all).toMatchObject({mode: "keyword", coverage: "indexed", incomplete: false});
    expect(all.hits).toHaveLength(3);
    expect(all.hits).toEqual(expect.arrayContaining([
      {ref: `user:${user._id}`}, {ref: `tag:${tag._id}`}, {ref: `sequence:${sequence._id}`},
    ]));
    for (const result of invalid) expect(result.status).toBe("invalid");
    const [rest, totals] = await (await search(request([
      {...item, cursor: first.nextCursor}, {...item, result: "counts", fields: undefined},
    ]))).json();
    expect(totals.count).toBe(all.hits.length);
    expect([...first.hits, ...rest.hits]).toEqual(all.hits);
    const opened = await (await fetchDocuments(request(all.hits))).json();
    for (const result of opened) expect(result).toMatchObject({status: "ok", title});
    await db.Users.rawUpdateOne({_id: user._id}, {$set: {hideFromPeopleDirectory: true}});
    await db.Tags.rawUpdateOne({_id: tag._id}, {$set: {name: "Renamed"}});
    await db.Sequences.rawUpdateOne({_id: sequence._id}, {$set: {draft: true}});
    const [stale] = await (await search(request([item]))).json();
    expect(stale).toMatchObject({status: "ok", hits: [], incomplete: true});
  }, 30000);

  it("uses the same public author and tag selection for recent writing as for listings", async () => {
    const user = await createDummyUser({isAdmin: true});
    const tag = await createDummyTag(user, {name: "Recent subject"});
    const post = await createDummyPost(user);
    const comment = await createDummyComment(user, {postId: post._id});
    const {Posts, Comments} = createAnonymousContext();
    await Posts.rawUpdateOne({_id: post._id}, {$set: {tagRelevance: {[tag._id]: 1}}});
    await exporter.updateDocument("Posts", post._id);
    await exporter.updateDocument("Comments", comment._id);
    await client.indices.refresh({index: ["posts", "comments"]});
    const include = ["recentPosts", "recentComments"];
    const items = [`user:${user._id}`, `tag:${tag._id}`, `post:${post._id}`].map(ref => ({ref, include}));
    const [profile, wiki, invalid] = await (await fetchDocuments(request(items))).json();
    for (const result of [profile, wiki]) {
      expect(result.recentPosts.hits).toMatchObject([{ref: `post:${post._id}`}]);
      expect(result.recentComments.hits).toMatchObject([{ref: `comment:${comment._id}`}]);
    }
    expect(invalid.status).toBe("invalid");
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {hideAuthor: true}});
    await Posts.rawUpdateOne({_id: post._id}, {$set: {tagRelevance: {}}});
    const [changed, untagged] = await (await fetchDocuments(request(items))).json();
    expect(changed.recentComments.hits).toEqual([]);
    expect(untagged.recentPosts.hits).toEqual([]);
    expect(untagged.recentComments.hits).toEqual([]);
  }, 30000);

  it("counts only verified documents, once per public author, tag and UTC interval", async () => {
    const db = createAnonymousContext();
    const user = await createDummyUser({isAdmin: true});
    const coauthor = await createDummyUser();
    const subject = await createDummyTag(user, {name: "Subject"});
    const privateTag = await createDummyTag(user, {name: "Private subject", adminOnly: true});
    const phrase = "unusual countable phrase";
    const post = await createDummyPost(user, {title: phrase});
    const comment = await createDummyComment(user, {
      postId: post._id, contents: {originalContents: {type: "markdown", data: phrase}},
    });
    await db.Posts.rawUpdateOne({_id: post._id}, {$set: {
      coauthorUserIds: [coauthor._id, coauthor._id],
      tagRelevance: {[subject._id]: 1, [privateTag._id]: 3}, postedAt: new Date("2019-12-31T23:59:59.000Z"),
    }});
    await db.Comments.rawUpdateOne({_id: comment._id}, {$set: {
      postedAt: new Date("2020-01-01T00:00:00.000Z"), baseScore: 100,
    }});
    await exporter.updateDocument("Posts", post._id);
    await exporter.updateDocument("Comments", comment._id);
    await client.indices.refresh({index: ["posts", "comments"]});

    const item = {mode: "keyword", query: `"${phrase}"`, result: "counts"};
    const [hits, total, years, month, authors, tags, first, ...invalid] = await (await search(request([
      {...item, result: "hits", fields: ["ref"]}, item, {...item, groupBy: "year"},
      {...item, groupBy: "month", publishedAfter: "2020-01-01"},
      {...item, groupBy: "author"}, {tags: [subject.slug], groupBy: "tag", result: "counts"},
      {...item, groupBy: "year", limit: 1},
      {...item, mode: "semantic"}, {...item, mode: "hybrid"}, {...item, mode: undefined},
      {...item, fields: ["ref"]}, {...item, sort: "karma"}, {groupBy: "year"},
    ]))).json();
    expect(total).toEqual({status: "ok", mode: "keyword", coverage: "indexed", count: hits.hits.length, incomplete: false});
    expect(years.count).toBe(2);
    expect(years.groups).toEqual(expect.arrayContaining([{value: "2020", count: 1}, {value: "2019", count: 1}]));
    expect(month).toMatchObject({count: 1, groups: [{value: "2020-01", count: 1}]});
    expect(authors).toMatchObject({count: 2, groups: [
      {value: `user:${user._id}`, count: 2}, {value: `user:${coauthor._id}`, count: 1},
    ]});
    expect(tags).toMatchObject({count: 2, groups: [{value: `tag:${subject._id}`, count: 2}]});
    expect(tags.groups).toHaveLength(1);
    for (const result of invalid) expect(result.status).toBe("invalid");
    const [next, different] = await (await search(request([
      {...item, groupBy: "year", cursor: first.nextCursor}, {...item, groupBy: "month", cursor: first.nextCursor},
    ]))).json();
    expect(first.count + next.count).toBe(total.count);
    expect([...first.groups, ...next.groups]).toEqual(years.groups);
    expect(different.status).toBe("invalid_cursor");

    await db.Comments.rawUpdateOne({_id: comment._id}, {$set: {hideAuthor: true, baseScore: 0}});
    const [masked, filtered, high] = await (await search(request([
      {...item, groupBy: "author", types: ["comments"]}, {...item, authors: [user.displayName]},
      {...item, karmaAbove: 50},
    ]))).json();
    expect(masked).toMatchObject({count: 1, groups: []});
    expect(filtered).toMatchObject({count: 1, incomplete: true});
    expect(high).toMatchObject({count: 0, incomplete: true});
    await db.Posts.rawUpdateOne({_id: post._id}, {$set: {unlisted: true}});
    const [stale] = await (await search(request([item]))).json();
    expect(stale).toMatchObject({count: 0, incomplete: true});
  }, 30000);

  it("applies the same review cutoff to keyword and vector results, including stale indexes", async () => {
    const cutoff = jest.spyOn(hideUnreviewedAuthorCommentsSettings, "get").mockReturnValue(sharedSettings.hideUnreviewedAuthorComments);
    const {Comments} = createAnonymousContext();
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const comment = await createDummyComment(user, {postId: post._id, contents: {
      originalContents: {type: "markdown", data: "historical example"},
    }});
    const ref = `comment:${comment._id}`;
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {authorIsUnreviewed: true, postedAt: new Date(sharedSettings.hideUnreviewedAuthorComments)}});
    expect(await indexResearchDocuments("comment", [comment._id])).toMatchObject({written: 1});
    await exporter.updateDocument("Comments", comment._id);
    await client.indices.refresh({index: "comments"});
    const queries = ["keyword", "semantic"].map(mode => ({mode, query: "historical", types: ["comments"], fields: ["ref"]}));
    const initial = await (await search(request(queries))).json();
    for (const result of initial) expect(result.hits).toEqual([{ref}]);
    cutoff.mockReturnValue(null);
    const missing = await (await search(request(queries))).json();
    for (const result of missing) expect(result.hits).toEqual([]);
    cutoff.mockReturnValue(sharedSettings.hideUnreviewedAuthorComments);
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {postedAt: new Date("2025-01-01")}});
    const stale = await (await search(request(queries))).json();
    for (const result of stale) expect(result.hits).toEqual([]);
  }, 30000);

  it("orders, filters and pages the same sources and opens them from another request", async () => {
    const {Posts, Comments} = createAnonymousContext();
    const user = await createDummyUser();
    const post = await createDummyPost(user, {title: "Synthetic discovery"});
    await Posts.rawUpdateOne({_id: post._id}, {$set: {baseScore: -4, postedAt: new Date("2018-01-01")}});
    const parent = await createDummyComment(user, {postId: post._id});
    const cited = await createDummyPost(user);
    const comment = await createDummyComment(user, {postId: post._id, parentCommentId: parent._id, contents: {
      originalContents: {type: "markdown", data: `Here is an example of synthetic discovery. [Source](/posts/${cited._id}/example)`},
    }});
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {baseScore: 51, postedAt: new Date("2020-01-01")}});
    await getSqlClient().none(`
      UPDATE "Comments" SET "postedAt" = "postedAt" + interval '123 microseconds' WHERE _id = $(id)
    `, {id: comment._id});
    await exporter.updateDocument("Posts", post._id);
    await exporter.updateDocument("Comments", comment._id);
    await client.indices.refresh({index: ["posts", "comments"]});

    const query = {mode: "keyword", query: '"synthetic discovery"', sort: "oldest", limit: 1};
    const [first, invalid, recent, filtered] = await (await search(request([
      query, {mode: "nonexistent"},
      {...query, sort: "karma", limit: 10, fields: ["ref"]},
      {...query, publishedBefore: "2020-01-01", authors: [user.displayName]},
    ]))).json();
    expect(first.status).toBe("ok");
    const postRef = `post:${post._id}`, ref = `comment:${comment._id}`;
    expect(first.hits[0]).toMatchObject({ref: postRef, karma: -4});
    expect(invalid.status).toBe("invalid");
    expect(recent.hits).toEqual([{ref}, {ref: postRef}]);
    expect(filtered.hits).toEqual(first.hits);
    const [second] = await (await search(request([{...query, cursor: first.nextCursor}]))).json();
    expect(second.hits[0]).toMatchObject({ref, match: {excerpt: expect.stringContaining("synthetic discovery")}});
    expect(second.nextCursor).toBeUndefined();
    const [opened] = await (await fetchDocuments(request([{ref: second.hits[0].ref}]))).json();
    expect(opened.body).toContain("synthetic discovery");
    const [discussion] = await (await getComments(request([{ref: second.hits[0].ref, direction: "ancestors", fields: ["ref"]}]))).json();
    expect(discussion.comments).toEqual([{ref: `comment:${parent._id}`}]);
    const [sources] = await (await getLinks(request([{ref: second.hits[0].ref}]))).json();
    expect(sources.links).toEqual([{sourceRef: ref, targetRef: `post:${cited._id}`}]);
    expect(await indexResearchDocuments("comment", [comment._id])).toMatchObject({written: 1});
    const [hybrid] = await (await search(request([{query: "synthetic discovery", fields: ["ref"]}]))).json();
    expect(hybrid).toMatchObject({status: "ok", mode: "hybrid", coverage: "top_k", hits: [{ref}, {ref: postRef}]});
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {baseScore: 0, hideAuthor: true}});
    const [stale, privateByline] = await (await search(request([
      {...query, types: ["comments"], karmaAbove: 0}, {...query, types: ["comments"], authors: [user.displayName]},
    ]))).json();
    expect(stale.hits).toEqual([]);
    expect(privateByline.hits).toEqual([]);
    await exporter.updateDocument("Comments", comment._id);
    await client.indices.refresh({index: "comments"});
    const [anonymous, above] = await (await search(request([
      {...query, types: ["comments"], sort: "karma"}, {...query, types: ["comments"], karmaAbove: 0},
    ]))).json();
    expect(anonymous.hits[0]).toMatchObject({ref, karma: 0, byline: null});
    expect(above.hits).toEqual([]);
    await Posts.rawUpdateOne({_id: post._id}, {$set: {draft: true}});
    const [hidden] = await (await search(request([query]))).json();
    expect(hidden).toMatchObject({status: "ok", hits: [], incomplete: true});
  }, 30000);

  it("shares evidence between independent HTTP clients and follows the discussion and citation", async () => {
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const parent = await createDummyComment(user, {postId: post._id});
    const cited = await createDummyComment(user, {postId: post._id});
    const data = `A case of deceptive alignment. [Source](/posts/${post._id}/source/comment/${cited._id})`;
    const comment = await createDummyComment(user, {
      postId: post._id, parentCommentId: parent._id, contents: {originalContents: {type: "markdown", data}},
    });
    await createAnonymousContext().Comments.rawUpdateOne({_id: comment._id}, {$set: {baseScore: -7, postedAt: new Date("2013-01-01")}});
    await indexResearchDocuments("comment", [comment._id]);
    await exporter.updateDocument("Comments", comment._id);
    await client.indices.refresh({index: "comments"});

    const handlers = new Map([
      ["/api/v1/search", search], ["/api/v1/fetch", fetchDocuments],
      ["/api/v1/get_comments", getComments], ["/api/v1/get_links", getLinks],
    ]);
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      const handler = handlers.get(url.pathname);
      if (!handler) return res.writeHead(404).end();
      const body = req.method === "POST" ? await text(req) : undefined;
      const response = await handler(new NextRequest(url, {method: req.method, body}));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Missing local test port");
      const args = [join(__dirname, "http_client.py"), String(address.port)];
      const found = await promisify(execFile)("python3", args);
      expect(found.stdout.trim()).toBe(`comment:${comment._id}`);
      const opened = await promisify(execFile)("python3", [...args, found.stdout.trim()]);
      expect(opened.stdout.trim()).toBe(`comment:${cited._id}`);
    } finally {
      await promisify(server.close.bind(server))();
    }
  }, 30000);

  it("keeps native scores and pages past missing Alignment Forum scores", async () => {
    const user = await createDummyUser();
    const post = await createDummyPost(user);
    const {Comments, Posts} = createAnonymousContext();
    await Posts.rawUpdateOne({_id: post._id}, {$set: {af: true}});
    const ids = [];
    for (const baseScore of [42, -17, 0]) {
      const comment = await createDummyComment(user, {postId: post._id, contents: {
        originalContents: {type: "markdown", data: "Crossforum fixture"},
      }});
      ids.push(comment._id);
      await Comments.rawUpdateOne({_id: comment._id}, {$set: {
        baseScore, af: true, afBaseScore: baseScore === 0 ? 0 : null, hideAuthor: true,
      }});
      await exporter.updateDocument("Comments", comment._id);
    }
    await exporter.updateDocument("Users", user._id);
    await client.indices.refresh({index: ["comments", "users"]});
    const query = {indexName: "comments", params: {query: "crossforum"}};
    const results = await Promise.all([
      mockSearchService.runQuery(query, defaultSearchOptions),
      mockSearchService.runUnifiedQuery(query),
    ]);
    const site = await siteSearch(new NextRequest("https://www.lesswrong.com/api/search?type=comments&search=crossforum"));
    expect(site.status).toBe(200);
    const markdown = await site.text();
    expect(markdown).toContain("Crossforum fixture");
    expect(markdown).not.toContain("<em>");
    const byKarma = {mode: "keyword", query: "crossforum", types: ["comments"], sort: "karma", limit: 2};
    const [first] = await (await search(request([byKarma], "www.alignmentforum.org"))).json();
    expect(first.hits).toMatchObject([{ref: `comment:${ids[2]}`, karma: 0}, {karma: null}]);
    const [last] = await (await search(request([{...byKarma, cursor: first.nextCursor}], "www.alignmentforum.org"))).json();
    expect(last).toMatchObject({status: "ok", hits: [{karma: null}]});
    expect(last.hits[0].ref).not.toBe(first.hits[1].ref);
    for (const result of results) {
      const hits = ids.map(id => result.hits.find(hit => hit._id === id));
      expect(hits.map(hit => hit?.baseScore)).toEqual([42, -17, 0]);
      for (const hit of hits) {
        expect(hit?.userId).toBeNull();
        expect(hit).not.toHaveProperty("contentsRevision");
        expect(hit).not.toHaveProperty("publicAfKarma");
      }
    }
  }, 30000);

  it("finds a repaired legacy comment in both indexes and drops stale versions on edit", async () => {
    const user = await createDummyUser({isAdmin: true});
    const post = await createDummyPost(user);
    const originalContents = {type: "markdown", data: "Evidence from the archive"};
    const comment = await createDummyComment(user, {postId: post._id, contents: {originalContents}});
    const context = createAdminContext({currentUser: user, forumType: "LessWrong"});
    const {Comments} = context;
    const ref = `comment:${comment._id}`;
    if (!comment.contents_latest) throw new Error("Missing fixture revision");
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {
      postedAt: new Date("2012-01-01"), contents_latest: null, "contents.originalContents": originalContents,
    }});
    const [before] = await (await fetchDocuments(request([{ref}]))).json();
    expect(before.body).toBe(originalContents.data);
    expect(await indexResearchDocuments("comment", [comment._id])).toMatchObject({documents: 0});

    // The independent repair restores only the pointer, leaving the inline copy intact.
    await Comments.rawUpdateOne({_id: comment._id}, {$set: {contents_latest: comment.contents_latest}});
    expect(await indexResearchDocuments("comment", [comment._id])).toMatchObject({written: 1});
    await exporter.updateDocument("Comments", comment._id);
    await client.indices.refresh({index: "comments"});
    const queries = ["keyword", "semantic"].map(mode => ({
      mode, query: "archive", authors: [`user:${user._id}`], fields: ["ref", "revision"],
    }));
    const found = await (await search(request(queries))).json();
    for (const result of found) expect(result.hits).toEqual([{ref, revision: comment.contents_latest}]);
    const [after] = await (await fetchDocuments(request([{ref}]))).json();
    expect(after.body).toBe(before.body);

    const data = "An amended observation";
    const edited = await updateComment({selector: {_id: comment._id}, data: {
      contents: {originalContents: {type: "markdown", data}},
    }}, context);
    expect(edited.contents_latest).not.toBe(comment.contents_latest);
    const stale = await (await search(request(queries))).json();
    for (const result of stale) expect(result.hits).toEqual([]);
    const [current] = await (await fetchDocuments(request([{ref}]))).json();
    expect(current.body).toBe(data);
  }, 30000);
});
