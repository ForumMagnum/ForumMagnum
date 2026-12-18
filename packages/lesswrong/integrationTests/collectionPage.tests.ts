import "./integrationTestSetup";
import { getSqlClientOrThrow } from "@/server/sql/sqlClient";
import { runQuery } from "@/server/vulcan-lib/query";
import { catchGraphQLErrors, createDummyTag, createDummyUser } from "./utils";

const postsQuery = `
  query Page($where: PostWhereInput!, $cursor: String, $limit: Int) {
    posts(where: $where, cursor: $cursor, limit: $limit) {
      results { _id userAgent }
      nextCursor
      totalCount
    }
  }
`;

describe("Collection pages", () => {
  const errors = catchGraphQLErrors();

  beforeAll(async () => {
    // More than 120 logged-in-only posts come before the first public result.
    // There are also inaccessible posts between the two public posts and after the last one.
    await getSqlClientOrThrow().none(`
      INSERT INTO "Posts" (_id, slug, title, "postedAt", "lastCommentedAt", status, "isFuture", "userId",
        "maxBaseScore", "userAgent", "onlyVisibleToLoggedIn", draft, "tagRelevance", af)
      SELECT 'post' || n, 'slug' || n, 'Test', '2025-01-01'::timestamptz + n * interval '1 day',
        now(), 2, false, 'author', 0, 'private', visibility = 'members', visibility = 'draft',
        '{"topic": 1, "zero": 0}', n = 2
      FROM (VALUES
        (10, 'draft'), (9, 'members'), (8, 'members'),
        (7, 'public'), (6, 'members'), (5, 'members'), (4, 'members'), (3, 'members'),
        (2, 'public'), (1, 'members')
        UNION ALL SELECT n, 'members' FROM generate_series(11, 130) n
      ) AS posts(n, visibility)
    `);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("refills in batches after access checks and exposes only visible boundaries", async () => {
    const where = { userIds: ["author"], tagId: "topic" };
    const queries = jest.spyOn(getSqlClientOrThrow(), "any");
    const first = await runQuery(postsQuery, { where, limit: 1 });
    // Refilling two posts at a time would take over 60 queries.
    expect(queries).toHaveBeenCalled();
    expect(queries.mock.calls.length).toBeLessThan(10);
    const cursor = first.data?.posts.nextCursor;
    expect(first.data?.posts).toEqual({
      results: [{ _id: "post7", userAgent: null }], nextCursor: expect.any(String), totalCount: null,
    });
    expect(Buffer.from(cursor, "base64url").toString()).toContain('"post7"');
    const last = await runQuery(postsQuery, { where, limit: 1, cursor });
    expect(last.data?.posts).toEqual({ results: [{ _id: "post2", userAgent: null }], nextCursor: null, totalCount: null });
    await expect(runQuery(postsQuery, { where: {}, cursor })).rejects.toThrow("Invalid cursor");
    await expect(runQuery(postsQuery, { where, cursor }, { forumType: "AlignmentForum" })).rejects.toThrow("Invalid cursor");
    errors.getErrors();
  });

  it("intersects filters with the site's default view and preserves existing callers", async () => {
    const { data } = await runQuery(`{
      old: posts(selector: {default: {postIds: ["post2", "post7"]}}, limit: 1, offset: 1) { results { _id } nextCursor }
      legacy: posts(input: {terms: {postIds: ["post2"]}}) { results { _id } }
      filtered: posts(where: {ids: ["post2", "post7"], slugs: ["slug2"]}) { results { _id } }
      empty: posts(where: {ids: []}) { results { _id } nextCursor }
      untagged: posts(where: {tagId: "zero"}) { results { _id } }
    }`);
    expect(data?.old).toEqual({ results: [{ _id: "post2" }], nextCursor: null });
    expect(data?.legacy.results).toEqual([{ _id: "post2" }]);
    expect(data?.filtered.results).toEqual([{ _id: "post2" }]);
    expect(data?.empty).toEqual({ results: [], nextCursor: null });
    expect(data?.untagged.results).toEqual([]);
    const af = await runQuery(postsQuery, { where: {} }, { forumType: "AlignmentForum" });
    expect(af.data?.posts.results).toEqual([{ _id: "post2", userAgent: null }]);
  });

  it("walks date ties and microseconds exactly, with inclusive gte and exclusive lt", async () => {
    await getSqlClientOrThrow().none(`
      INSERT INTO "Comments" (_id, "postId", "userId", "postedAt", rejected)
      SELECT 'c' || n, 'post2', 'reader', '2025-01-01T00:00:00Z'::timestamptz + us * interval '1 microsecond', n = 4
      FROM (VALUES (1, 0), (2, 111), (3, 111), (4, 222), (5, 999), (6, 1000)) AS dates(n, us)
    `);
    const ids = [];
    const variables: { cursor: string | null } = { cursor: null };
    do {
      const { data } = await runQuery(`
        query Comments($cursor: String) {
          comments(where: {postIds: ["post2"], userIds: ["reader"], postedAt: {
            gte: "2025-01-01T00:00:00.000Z", lt: "2025-01-01T00:00:00.001Z"
          }}, cursor: $cursor, limit: 1) {
            results { _id }
            nextCursor
          }
        }
      `, variables);
      ids.push(data?.comments.results[0]._id);
      variables.cursor = data?.comments.nextCursor;
    } while (variables.cursor && ids.length < 6);
    expect(ids).toEqual(["c5", "c3", "c2", "c1"]);
    expect(variables.cursor).toBeNull();
  });

  it("applies the posts view and post access checks before paginating comments", async () => {
    await getSqlClientOrThrow().none(`
      INSERT INTO "Comments" (_id, "postId", "userId", "postedAt", contents)
      SELECT 'reply' || n, 'post' || n, 'reviewer', '2025-03-01T00:00:00Z'::timestamptz + n * interval '1 day',
        '{"originalContents":{"type":"markdown","data":"Reply"}}'
      FROM unnest(ARRAY[2, 7, 8, 9, 10]) n
    `);
    const query = `
      query TaggedComments($post: PostWhereInput, $cursor: String) {
        comments(where: {post: $post, userIds: ["reviewer"], postedAt: {gte: "2025-03-01T00:00:00.000Z"}},
                 cursor: $cursor, limit: 1) {
          results { _id contents { markdown } }
          nextCursor
        }
      }
    `;
    // A guest can read the comment on post9, but can't learn whether that post matches a tag.
    const direct = await runQuery('{ comments(where: {postIds: ["post9"]}) { results { _id } } }');
    expect(direct.data?.comments.results).toEqual([{ _id: "reply9" }]);
    const post = { tagId: "topic", userIds: ["author"] };
    const first = await runQuery(query, { post });
    expect(first.data?.comments.results).toEqual([{ _id: "reply7", contents: { markdown: "Reply" } }]);
    const last = await runQuery(query, { post, cursor: first.data?.comments.nextCursor });
    expect(last.data?.comments.results[0]._id).toBe("reply2");
    expect(last.data?.comments.nextCursor).toBeNull();
    const missing = await runQuery(query, { post: { tagId: "zero" } });
    expect(missing.data?.comments).toEqual({ results: [], nextCursor: null });
    const member = await runQuery(query, { post }, { currentUser: await createDummyUser() });
    expect(member.data?.comments.results[0]._id).toBe("reply9");
  });

  it("returns ordinary user and tag fields with their usual permissions", async () => {
    const user = await createDummyUser();
    const tag = await createDummyTag(user);
    const { data } = await runQuery(`
      query BySlug($user: String!, $tag: String!, $id: String!) {
        named: users(selector: {usersByUserIds: {userIds: [$id]}}) { results { _id } }
        users(where: {slugs: [$user], createdAt: {gte: "2000-01-01T00:00:00.000Z"}}) { results { _id email } }
        tags(where: {slugs: [$tag]}) { results { _id } nextCursor }
      }
    `, { user: user.slug, tag: tag.slug, id: user._id });
    expect(data?.named.results).toEqual([{ _id: user._id }]);
    expect(data?.users.results).toEqual([{ _id: user._id, email: null }]);
    expect(data?.tags).toEqual({ results: [{ _id: tag._id }], nextCursor: null });
  });

  it("rejects mixed pagination modes, invalid limits and malformed cursors", async () => {
    for (const args of ["selector: {default: {}}", "input: {}", "offset: 0", "enableTotal: true"]) {
      await expect(runQuery(`{ posts(where: {}, ${args}) { nextCursor } }`)).rejects.toThrow("where cannot be combined");
    }
    await expect(runQuery('{ posts(cursor: "x") { nextCursor } }')).rejects.toThrow("cursor requires where");
    await expect(runQuery(postsQuery, { where: {}, cursor: "invalid" })).rejects.toThrow("Invalid cursor");
    await expect(runQuery(postsQuery, { where: {}, limit: 0 })).rejects.toThrow("limit must be positive");
    errors.getErrors();
  });
});
