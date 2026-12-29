import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

/**
 * The start of the HTML of a long published revision, so that an excerpt of it
 * can be made without loading the whole thing. These are created the first time
 * they're needed; see `@/server/collections/revisions/revisionExcerpts`, which
 * also says when this table has to be cleared.
 */
const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  revisionId: {
    database: {
      type: "VARCHAR(27)",
      foreignKey: "Revisions",
      nullable: false,
    },
  },
  html: {
    database: {
      type: "TEXT",
      nullable: false,
    },
  },
} satisfies Record<string, CollectionFieldSpecification<"RevisionHtmlHeads">>;

export default schema;
