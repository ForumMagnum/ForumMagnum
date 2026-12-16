import schema from "@/lib/collections/researchEmbeddings/newSchema";
import { createCollection } from "@/lib/vulcan-lib/collections";
import { DatabaseIndexSet } from "@/lib/utils/databaseIndexSet";

export const ResearchEmbeddings: ResearchEmbeddingsCollection = createCollection({
  collectionName: "ResearchEmbeddings",
  typeName: "ResearchEmbedding",
  schema,
  getIndexes: () => {
    const indexes = new DatabaseIndexSet();
    indexes.addIndex("ResearchEmbeddings", {sourceRef: 1, chunk: 1}, {unique: true});
    return indexes;
  },
});

export default ResearchEmbeddings;
