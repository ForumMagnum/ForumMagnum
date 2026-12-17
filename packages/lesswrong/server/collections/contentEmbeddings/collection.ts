import schema from "@/lib/collections/contentEmbeddings/newSchema";
import { createCollection } from "@/lib/vulcan-lib/collections";
import { DatabaseIndexSet } from "@/lib/utils/databaseIndexSet";

export const ContentEmbeddings: ContentEmbeddingsCollection = createCollection({
  collectionName: "ContentEmbeddings",
  typeName: "ContentEmbedding",
  schema,
  getIndexes: () => {
    const indexes = new DatabaseIndexSet();
    indexes.addIndex("ContentEmbeddings", {sourceRef: 1, chunk: 1}, {unique: true});
    return indexes;
  },
});

export default ContentEmbeddings;
