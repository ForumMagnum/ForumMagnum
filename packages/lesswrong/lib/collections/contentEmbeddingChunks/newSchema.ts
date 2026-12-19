import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

export const contentEmbeddingDimensions = 1024;

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  documentRef: {database: {type: "TEXT", nullable: false}},
  chunk: {database: {type: "INTEGER", nullable: false}},
  embedding: {database: {type: `VECTOR(${contentEmbeddingDimensions})`, nullable: false}},
} satisfies Record<string, CollectionFieldSpecification<"ContentEmbeddingChunks">>;

export default schema;
