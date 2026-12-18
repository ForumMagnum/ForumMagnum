import "./integrationTestSetup";
import { createDummyComment, createDummyPost, createDummyUser } from "./utils";
import { Chapters } from "@/server/collections/chapters/collection";
import { Posts } from "@/server/collections/posts/collection";
import { createSequence } from "@/server/collections/sequences/mutations";
import { Users } from "@/server/collections/users/collection";
import { computeContextFromUser } from "@/server/vulcan-lib/apollo-server/context";
import { runQuery } from "@/server/vulcan-lib/query";

const mockRunUnifiedQuery = jest.fn();
jest.mock("@/server/search/searchRequest", () => ({
  getSearchService: () => ({ runUnifiedQuery: mockRunUnifiedQuery }),
}));

it("returns public work after account deletion, but drops both a post and its comments when the post becomes private", async () => {
  const author = await createDummyUser();
  const post = await createDummyPost(author, { draft: false });
  const comment = await createDummyComment(author, { postId: post._id });
  await Posts.rawUpdateOne(post._id, { $set: { userAgent: "private" } });
  await Users.rawUpdateOne(author._id, { $set: { deleted: true } });

  mockRunUnifiedQuery.mockResolvedValue({
    hits: [{ _index: "comments", _id: comment._id }, { _index: "posts", _id: post._id }],
    nbPages: 2,
  });
  const query = `{
    search(query: "test", limit: 2) {
      results {
        ... on Post { _id userAgent contents { markdown } }
        ... on Comment { _id contents { markdown } }
      }
      nextPage
    }
  }`;
  const visible = await runQuery(query, {}, { currentUser: null });
  expect(visible.data?.search.results).toEqual([
    { _id: comment._id, contents: { markdown: expect.stringContaining("test comment") } },
    { _id: post._id, userAgent: null, contents: { markdown: expect.stringContaining("test post") } },
  ]);

  await Posts.rawUpdateOne(post._id, { $set: { draft: true } });
  const hidden = await runQuery(query, {}, { currentUser: null });
  expect(hidden.data?.search).toEqual({ results: [], nextPage: 1 });
});

it("stops matching a former coauthor on both a post and its sequence before the index catches up", async () => {
  const author = await createDummyUser();
  const coauthor = await createDummyUser();
  const post = await createDummyPost(author, { draft: false });
  await Posts.rawUpdateOne(post._id, { $set: { coauthorUserIds: [coauthor._id] } });
  const context = computeContextFromUser({ user: author, isSSR: false });
  const sequence = await createSequence({ data: { title: "Test sequence", draft: false } }, context);
  await Chapters.rawUpdateOne({ sequenceId: sequence._id }, { $set: { postIds: [post._id] } });

  mockRunUnifiedQuery.mockResolvedValue({
    hits: [{ _index: "posts", _id: post._id }, { _index: "sequences", _id: sequence._id }],
    nbPages: 1,
  });
  const query = `query SearchByAuthor($id: String!) {
    search(query: "test", authorIds: [$id]) {
      results { ... on Post { _id } ... on Sequence { _id } }
    }
  }`;
  const before = await runQuery(query, { id: coauthor._id }, { currentUser: null });
  expect(before.data?.search.results).toEqual([{ _id: post._id }, { _id: sequence._id }]);

  await Posts.rawUpdateOne(post._id, { $set: { coauthorUserIds: [] } });
  const after = await runQuery(query, { id: coauthor._id }, { currentUser: null });
  expect(after.data?.search.results).toEqual([]);
});
