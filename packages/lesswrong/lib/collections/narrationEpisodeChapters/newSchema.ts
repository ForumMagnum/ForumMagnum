import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

/**
 * Where in a podcast episode a section of its post begins. An episode has one
 * of these for each heading in the post's table of contents that's read out
 * in it, which is what the outline in the episode's show notes is made from.
 */
const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,

  narrationEpisodeId: {
    database: {
      type: "VARCHAR(27)",
      foreignKey: "NarrationEpisodes",
      nullable: false,
    },
  },
  /** How far into the episode's audio the section's heading is read */
  startMs: {
    database: {
      type: "INTEGER",
      nullable: false,
    },
  },
  /** The heading, as the post's table of contents has it */
  title: {
    database: {
      type: "TEXT",
      nullable: false,
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"NarrationEpisodeChapters">>;

export default schema;
