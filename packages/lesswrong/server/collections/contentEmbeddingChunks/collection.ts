import schema from "@/lib/collections/contentEmbeddingChunks/newSchema";
import { createCollection } from "@/lib/vulcan-lib/collections";
import { DatabaseIndexSet } from "@/lib/utils/databaseIndexSet";

export const contentEmbeddingIndex = `
  CREATE INDEX IF NOT EXISTS "idx_ContentEmbeddingChunks_cosine"
  ON "ContentEmbeddingChunks" USING hnsw (embedding halfvec_cosine_ops);
`;

export const ContentEmbeddingChunks: ContentEmbeddingChunksCollection = createCollection({
  collectionName: "ContentEmbeddingChunks",
  typeName: "ContentEmbeddingChunk",
  schema,
  getIndexes: () => {
    const indexes = new DatabaseIndexSet();
    indexes.addIndex("ContentEmbeddingChunks", {collectionName: 1, documentId: 1, chunk: 1}, {unique: true});
    indexes.addCustomPgIndex(contentEmbeddingIndex);
    return indexes;
  },
});

export default ContentEmbeddingChunks;
