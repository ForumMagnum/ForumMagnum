import schema from "@/lib/collections/contentEmbeddingChunks/newSchema";
import { createCollection } from "@/lib/vulcan-lib/collections";
import { DatabaseIndexSet } from "@/lib/utils/databaseIndexSet";

export const ContentEmbeddingChunks: ContentEmbeddingChunksCollection = createCollection({
  collectionName: "ContentEmbeddingChunks",
  typeName: "ContentEmbeddingChunk",
  schema,
  getIndexes: () => {
    const indexes = new DatabaseIndexSet();
    indexes.addIndex("ContentEmbeddingChunks", {collectionName: 1, documentId: 1, chunk: 1}, {unique: true});
    return indexes;
  },
});

export default ContentEmbeddingChunks;
