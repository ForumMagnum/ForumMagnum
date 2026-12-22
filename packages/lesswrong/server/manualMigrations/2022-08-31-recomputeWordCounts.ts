import { registerMigration, forEachDocumentBatchInCollection } from "./migrationUtils";
import { getEditableCollectionNames, getEditableFieldNamesForCollection } from '@/server/editor/editableSchemaFieldHelpers';
import { getCollection } from "../collections/allCollections";
import { dataToWordCount } from "../editor/conversionUtils";
import { Revisions } from "../../server/collections/revisions/collection";
import { createAnonymousContext } from "../vulcan-lib/createContexts";
import { getStoredOriginalContentsForRevision } from "@/lib/collections/revisions/helpers";

/**
 * This migration recomputes word counts in batches for all Revisions and editable
 * fields using dataToWordCount. It's based on 2019-02-14-computeWordCounts
 * which only creates word counts for documents where the field is undefined.
 */
export default registerMigration({
  name: "recomputeWordCounts",
  dateWritten: "2022-08-31",
  idempotent: true,
  action: async () => {
    await forEachDocumentBatchInCollection({
      collection: Revisions,
      batchSize: 1000,
      callback: async (documents: DbRevision[]) => {
        // A new context for each batch, so that its loaders don't accumulate
        // the contents of every revision
        const context = createAnonymousContext();
        const updates: Array<any> = [];
        for (const doc of documents) {
          const originalContents = await getStoredOriginalContentsForRevision(doc, context);
          if (!originalContents) continue;
          const { data, type } = originalContents;
          const wordCount = await dataToWordCount(data, type, context);
          if (wordCount !== doc.wordCount) {
            updates.push({
              updateOne: {
                filter: { _id: doc._id },
                update: {
                  $set: {
                    wordCount: wordCount
                  }
                }
              }
            });
          }
        }
        // eslint-disable-next-line no-console
        console.log(`Writing ${updates.length} word counts for Revisions`);
        if (updates.length) {
          await Revisions.rawCollection().bulkWrite(updates, { ordered: false });
        }
      },
    });
    for (const collectionName of getEditableCollectionNames()) {
      for (const fieldName of getEditableFieldNamesForCollection(collectionName)) {
        const collection: CollectionBase<any> = getCollection(collectionName)
        await forEachDocumentBatchInCollection({
          collection,
          batchSize: 1000,
          callback: async (documents: AnyBecauseTodo[]) => {
            const context = createAnonymousContext();
            const updates: Array<any> = [];
            for (const doc of documents) {
              // Only documents written before RevisionOriginalContents still
              // have a copy of the contents
              if (doc[fieldName]?.originalContents) {
                const { data, type } = doc[fieldName].originalContents;
                const wordCount = await dataToWordCount(data, type, context);
                if (wordCount !== doc[fieldName].wordCount) {
                  updates.push({
                    updateOne: {
                      filter: { _id: doc._id },
                      update: {
                        $set: {
                          [`${fieldName}.wordCount`]: wordCount
                        }
                      }
                    }
                  });
                }
              }
            }
            // eslint-disable-next-line no-console
            console.log(`Writing ${updates.length} word counts for ${collectionName}`);
            if (updates.length) {
              await collection.rawCollection().bulkWrite(updates, { ordered: false });
            }
          },
        });
      }
    }
  },
});
