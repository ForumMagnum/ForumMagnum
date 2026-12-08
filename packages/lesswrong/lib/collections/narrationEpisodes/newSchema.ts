import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,

  /** The post that this is the podcast episode of. A post has at most one. */
  postId: {
    database: {
      type: "VARCHAR(27)",
      foreignKey: "Posts",
      nullable: false,
    },
  },
  /**
   * The script that the episode's audio is of. An episode is made once and
   * isn't made again when its post is edited, so this isn't always the post's
   * current script.
   *
   * This and the other results are null while the episode's file is being put
   * together. The row is created before that starts, to claim it; see
   * server/narration/generationClaims.ts. The podcast feeds only have episodes
   * that are finished.
   */
  narrationScriptId: {
    database: {
      type: "VARCHAR(27)",
      foreignKey: "NarrationScripts",
      nullable: true,
    },
  },
  /** The whole narration as one MP3 file: the audio of the script's segments, joined */
  audioUrl: {
    database: {
      type: "TEXT",
      nullable: true,
    },
  },
  byteLength: {
    database: {
      type: "INTEGER",
      nullable: true,
    },
  },
  durationMs: {
    database: {
      type: "INTEGER",
      nullable: true,
    },
  },
  /**
   * The ID that the episode had in Type III Audio's podcast feeds, for a post
   * that had an episode there before our feeds took their place. A feed
   * identifies the episode by this, so that podcast apps that were subscribed
   * to Type III Audio's feed, and were redirected to ours, don't take it for
   * a new episode. Null for every other episode, which is identified by its
   * post's ID.
   */
  type3EpisodeGuid: {
    database: {
      type: "TEXT",
      nullable: true,
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"NarrationEpisodes">>;

export default schema;
