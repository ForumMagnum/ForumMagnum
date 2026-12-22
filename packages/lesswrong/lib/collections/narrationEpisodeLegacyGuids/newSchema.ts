import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

/**
 * The ID that a post's podcast episode had in a feed that someone else
 * published for us, before one of our own feeds took that feed's place. Our
 * feed gives the episode the same ID, so that the podcast apps that were
 * subscribed to the old feed, and were redirected to ours, don't take it for
 * a new episode. These are kept by post rather than on our episodes, because
 * the old feeds stop being readable once they redirect, and that can be
 * before we've made our own episode of a post that they had.
 */
const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,

  postId: {
    database: {
      type: "VARCHAR(27)",
      foreignKey: "Posts",
      nullable: false,
    },
  },
  /**
   * Whose feed the ID is from: Type III Audio's own feeds, which all gave an
   * episode the same ID, or the feed that it published through Buzzsprout.
   * A post has at most one ID from each.
   */
  source: {
    database: {
      type: "TEXT",
      nullable: false,
      typescriptType: '"type3" | "buzzsprout"',
    },
  },
  guid: {
    database: {
      type: "TEXT",
      nullable: false,
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"NarrationEpisodeLegacyGuids">>;

export default schema;
