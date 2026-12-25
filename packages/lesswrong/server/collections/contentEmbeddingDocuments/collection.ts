import schema from "@/lib/collections/contentEmbeddingDocuments/newSchema";
import { createCollection } from "@/lib/vulcan-lib/collections";
import { DatabaseIndexSet } from "@/lib/utils/databaseIndexSet";

export const ContentEmbeddingDocuments: ContentEmbeddingDocumentsCollection = createCollection({
  collectionName: "ContentEmbeddingDocuments",
  typeName: "ContentEmbeddingDocument",
  schema,
  getIndexes: () => {
    const indexes = new DatabaseIndexSet();
    indexes.addIndex("ContentEmbeddingDocuments", {collectionName: 1, documentId: 1}, {unique: true});
    return indexes;
  },
});

export default ContentEmbeddingDocuments;
