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
   * The start of the post's text, as plain paragraphs with a blank line
   * between them: what the podcast feeds' show notes quote. It's taken from
   * the revision that the audio is of. Null while the episode's file is being
   * put together, and for an episode that was made before these were kept,
   * until the fillNarrationEpisodeExcerpts migration gives it one.
   */
  excerpt: {
    database: {
      type: "TEXT",
      nullable: true,
    },
  },
  /**
   * Unused, and to be dropped once no deployed code writes it. The IDs that
   * episodes had in other publishers' feeds are in NarrationEpisodeLegacyGuids,
   * which these were copied to when that table was made.
   */
  type3EpisodeGuid: {
    database: {
      type: "TEXT",
      nullable: true,
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"NarrationEpisodes">>;

export default schema;
