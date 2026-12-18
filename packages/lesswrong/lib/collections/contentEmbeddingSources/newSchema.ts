import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  sourceRef: {database: {type: "TEXT", nullable: false}},
  inputHash: {database: {type: "TEXT", nullable: false}},
  revisionId: {database: {type: "VARCHAR(27)", nullable: false, foreignKey: "Revisions"}},
  model: {database: {type: "TEXT", nullable: false}},
} satisfies Record<string, CollectionFieldSpecification<"ContentEmbeddingSources">>;

export default schema;
