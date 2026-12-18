import schema from "@/lib/collections/contentEmbeddingSources/newSchema";
import { createCollection } from "@/lib/vulcan-lib/collections";
import { DatabaseIndexSet } from "@/lib/utils/databaseIndexSet";

export const ContentEmbeddingSources: ContentEmbeddingSourcesCollection = createCollection({
  collectionName: "ContentEmbeddingSources",
  typeName: "ContentEmbeddingSource",
  schema,
  getIndexes: () => {
    const indexes = new DatabaseIndexSet();
    indexes.addIndex("ContentEmbeddingSources", {sourceRef: 1}, {unique: true});
    return indexes;
  },
});

export default ContentEmbeddingSources;
