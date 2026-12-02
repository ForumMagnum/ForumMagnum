import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

/**
 * When each part of a narration script is said in a recording of the post
 * that the script is of. A recording is aligned once with each script that
 * its post gets, since a script's blocks are what timings refer to.
 */
const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,

  narrationRecordingId: {
    database: {
      type: "VARCHAR(27)",
      foreignKey: "NarrationRecordings",
      nullable: false,
    },
    graphql: {
      outputType: "String!",
      canRead: ["guests"],
    },
  },
  narrationScriptId: {
    database: {
      type: "VARCHAR(27)",
      foreignKey: "NarrationScripts",
      nullable: false,
    },
    graphql: {
      outputType: "String!",
      canRead: ["guests"],
    },
  },
  /**
   * Null while the recording is being aligned. The row is created before the
   * aligning starts, to claim it; see server/narration/generationClaims.ts.
   * The API only sends alignments that are finished.
   */
  timingsUrl: {
    database: {
      type: "TEXT",
      nullable: true,
    },
    graphql: {
      outputType: "String",
      canRead: ["guests"],
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"NarrationRecordingAlignments">>;

export default schema;
