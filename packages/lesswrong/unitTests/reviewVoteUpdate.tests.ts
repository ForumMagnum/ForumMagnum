const mockRawUpdateOne = jest.fn(async (..._a: unknown[]) => undefined);
const mockPostsFindOne = jest.fn(async (..._a: unknown[]) => ({ _id: "post1" }));
const mockPostsFind = jest.fn((..._a: unknown[]) => ({ fetch: async () => [] }));
const mockReviewVotesFind = jest.fn((..._a: unknown[]) => ({ fetch: async () => [] as unknown[] }));
const mockReviewVotesFindOne = jest.fn(async (..._a: unknown[]) => null);
const mockUsersFind = jest.fn((..._a: unknown[]) => ({ fetch: async () => [{ _id: "user1", karma: 100 }] }));
const mockCreateReviewVote = jest.fn(async (..._a: unknown[]) => undefined);
const mockUpdateReviewVote = jest.fn(async (..._a: unknown[]) => undefined);

jest.mock("@/server/collections/posts/collection", () => ({
  __esModule: true,
  default: { findOne: (...a: unknown[]) => mockPostsFindOne(...a), find: (...a: unknown[]) => mockPostsFind(...a), rawUpdateOne: (...a: unknown[]) => mockRawUpdateOne(...a) },
  Posts: { findOne: (...a: unknown[]) => mockPostsFindOne(...a), find: (...a: unknown[]) => mockPostsFind(...a), rawUpdateOne: (...a: unknown[]) => mockRawUpdateOne(...a) },
}));

jest.mock("@/server/collections/reviewVotes/collection", () => ({
  __esModule: true,
  default: { find: (...a: unknown[]) => mockReviewVotesFind(...a), findOne: (...a: unknown[]) => mockReviewVotesFindOne(...a) },
  ReviewVotes: { find: (...a: unknown[]) => mockReviewVotesFind(...a), findOne: (...a: unknown[]) => mockReviewVotesFindOne(...a) },
}));

jest.mock("@/server/collections/users/collection", () => ({
  __esModule: true,
  default: { find: (...a: unknown[]) => mockUsersFind(...a) },
  Users: { find: (...a: unknown[]) => mockUsersFind(...a) },
}));

jest.mock("@/server/postPageCache/invalidatePostPageCache", () => ({
  invalidatePostPageCache: jest.fn(async (..._a: unknown[]) => undefined),
}));

jest.mock("@/lib/utils/schemaUtils", () => ({
  ACCESS_FILTERED: Symbol("ACCESS_FILTERED"),
  accessFilterSingle: async (_u: unknown, _c: unknown, doc: unknown) => doc,
}));

jest.mock("@/server/collections/reviewVotes/mutations", () => ({
  createReviewVote: (...a: unknown[]) => mockCreateReviewVote(...a),
  updateReviewVote: (...a: unknown[]) => mockUpdateReviewVote(...a),
}));

import { updateReviewVoteTotals } from "../server/reviewVoteUpdate";
import { reviewVoteGraphQLMutations } from "../server/resolvers/reviewVoteResolvers";

describe("review vote qualitativeScore validation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejects out-of-range qualitativeScore in submitReviewVote", async () => {
    const context = { currentUser: { _id: "user1" } } as unknown as ResolverContext;
    for (const badScore of [-1, 8, 100, 1.5]) {
      await expect(
        reviewVoteGraphQLMutations.submitReviewVote(
          undefined,
          { postId: "post1", qualitativeScore: badScore, quadraticChange: 0, newQuadraticScore: 0, comment: "", year: "2024", dummy: false, reactions: [] },
          context
        )
      ).rejects.toThrow("Invalid qualitativeScore");
    }
    expect(mockCreateReviewVote).not.toHaveBeenCalled();
  });

  it("skips out-of-range qualitativeScore values without crashing in updateReviewVoteTotals", async () => {
    mockReviewVotesFind.mockReturnValue({
      fetch: async () => [
        { _id: "v1", userId: "user1", postId: "post1", qualitativeScore: 100, quadraticScore: 0, dummy: false },
        { _id: "v2", userId: "user1", postId: "post1", qualitativeScore: -1, quadraticScore: 0, dummy: false },
        { _id: "v3", userId: "user1", postId: "post1", qualitativeScore: 6, quadraticScore: 0, dummy: false },
      ],
    });

    await updateReviewVoteTotals("nominationVote");
    expect(mockRawUpdateOne).toHaveBeenCalledTimes(2);
  });
});
