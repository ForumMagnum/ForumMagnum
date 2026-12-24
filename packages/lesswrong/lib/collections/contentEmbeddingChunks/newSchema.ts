import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

export const contentEmbeddingDimensions = 1024;

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  collectionName: {database: {type: "TEXT", typescriptType: "CollectionNameString", nullable: false}},
  documentId: {database: {type: "VARCHAR(27)", nullable: false}},
  chunk: {database: {type: "INTEGER", nullable: false}},
  embedding: {database: {type: `HALFVEC(${contentEmbeddingDimensions})`, nullable: false}},
} satisfies Record<string, CollectionFieldSpecification<"ContentEmbeddingChunks">>;

export default schema;
