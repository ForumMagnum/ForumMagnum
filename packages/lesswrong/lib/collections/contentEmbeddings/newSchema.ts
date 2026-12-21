import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

export const contentEmbeddingDimensions = 1024;

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  sourceRef: {database: {type: "TEXT", nullable: false}},
  inputHash: {database: {type: "TEXT", nullable: false}},
  revisionId: {database: {type: "VARCHAR(27)", nullable: false}},
  model: {database: {type: "TEXT", nullable: false}},
  chunk: {database: {type: "INTEGER", nullable: false}},
  embedding: {database: {type: `VECTOR(${contentEmbeddingDimensions})`, nullable: true}},
} satisfies Record<string, CollectionFieldSpecification<"ContentEmbeddings">>;

export default schema;
