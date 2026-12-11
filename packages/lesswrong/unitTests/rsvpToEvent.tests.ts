const mockUpdatePost = jest.fn(async ({ data }: { data: unknown }) => ({ _id: "post1", ...(data as object) }));
const mockCreateNotification = jest.fn(async () => undefined);

jest.mock("../server/collections/posts/mutations", () => ({
  updatePost: (args: { data: unknown }) => mockUpdatePost(args),
}));

jest.mock("../server/notificationCallbacksHelpers", () => ({
  createNotification: () => mockCreateNotification(),
}));

jest.mock("../lib/utils/schemaUtils", () => ({
  accessFilterSingle: async (_user: unknown, _col: unknown, doc: unknown) => doc,
}));

jest.mock("@/server/vulcan-lib/createContexts", () => ({
  createAnonymousContext: () => ({}),
}));

import { rsvpToEventsMutations } from "../server/rsvpToEvent";

const submitRsvp = rsvpToEventsMutations.RSVPToEvent;
const restoreRsvp = rsvpToEventsMutations.RestoreRSVPToEvent;

const makeContext = () => ({
  currentUser: { _id: "user1" },
  forumType: "LessWrong",
  loaders: {
    Posts: {
      load: jest.fn(async () => ({ _id: "post1", isEvent: true, userId: "host1", rsvps: [] })),
    },
  },
}) as unknown as ResolverContext;

describe("rsvpToEventsMutations", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejects Object.prototype property names in RSVPToEvent", async () => {
    for (const invalidResponse of ["toString", "constructor", "valueOf", "__proto__"]) {
      await expect(
        submitRsvp(
          undefined,
          { postId: "post1", name: "Alice", email: "a@example.com", nonPublic: false, response: invalidResponse },
          makeContext()
        )
      ).rejects.toThrow("Error submitting RSVP: Invalid response");
    }
    expect(mockUpdatePost).not.toHaveBeenCalled();
  });

  it("rejects Object.prototype property names in RestoreRSVPToEvent", async () => {
    const context = {
      ...makeContext(),
      currentUser: { _id: "host1" },
    } as unknown as ResolverContext;

    for (const invalidResponse of ["toString", "constructor", "valueOf"]) {
      await expect(
        restoreRsvp(
          undefined,
          {
            postId: "post1",
            rsvp: { name: "Alice", response: invalidResponse, createdAt: new Date() } as RSVPInput,
          },
          context
        )
      ).rejects.toThrow("Error restoring RSVP: Invalid response");
    }
    expect(mockUpdatePost).not.toHaveBeenCalled();
  });
});
