import { DEFAULT_CREATED_AT_FIELD, DEFAULT_ID_FIELD } from "@/lib/collections/helpers/sharedFieldConstants";

export const contentEmbeddingModel = "voyage-context-4";
export const contentEmbeddingDimensions = 1024;

const schema = {
  _id: DEFAULT_ID_FIELD,
  createdAt: DEFAULT_CREATED_AT_FIELD,
  collectionName: {database: {type: "TEXT", typescriptType: "CollectionNameString", nullable: false}},
  documentId: {database: {type: "VARCHAR(27)", nullable: false}},
  chunk: {database: {type: "INTEGER", nullable: false}},
  embedding: {database: {type: `HALFVEC(${contentEmbeddingDimensions})`, nullable: false}},
  // Binary quantization of the embedding, which keeps only the sign of each dimension. Searches compare this with every
  // chunk that matches the filters, since it's small enough to stay in memory, and only read the full embeddings of the closest.
  binaryEmbedding: {database: {type: `BIT(${contentEmbeddingDimensions})`, nullable: false}},
  // Copied from the document, because joining to it makes filtered searches several times slower
  postId: {database: {type: "VARCHAR(27)", foreignKey: "Posts"}},
  tagId: {database: {type: "VARCHAR(27)", foreignKey: "Tags"}},
  userId: {database: {type: "VARCHAR(27)", foreignKey: "Users"}},
  postedAt: {database: {type: "TIMESTAMPTZ", nullable: false}},
  af: {database: {type: "BOOL", nullable: false}},
} satisfies Record<string, CollectionFieldSpecification<"ContentEmbeddingChunks">>;

export default schema;
