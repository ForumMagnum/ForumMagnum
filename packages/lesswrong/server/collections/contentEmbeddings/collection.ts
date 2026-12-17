import schema from "@/lib/collections/contentEmbeddings/newSchema";
import { createCollection } from "@/lib/vulcan-lib/collections";
import { DatabaseIndexSet } from "@/lib/utils/databaseIndexSet";

export const contentEmbeddingIndex = `
  CREATE INDEX IF NOT EXISTS "idx_ContentEmbeddings_cosine"
  ON "ContentEmbeddings" USING hnsw (embedding vector_cosine_ops);
`;

export const ContentEmbeddings: ContentEmbeddingsCollection = createCollection({
  collectionName: "ContentEmbeddings",
  typeName: "ContentEmbedding",
  schema,
  getIndexes: () => {
    const indexes = new DatabaseIndexSet();
    indexes.addIndex("ContentEmbeddings", {sourceRef: 1, chunk: 1}, {unique: true});
    indexes.addCustomPgIndex(contentEmbeddingIndex);
    return indexes;
  },
});

export default ContentEmbeddings;
