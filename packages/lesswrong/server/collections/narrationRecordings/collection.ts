import schema from '@/lib/collections/narrationRecordings/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const NarrationRecordings: NarrationRecordingsCollection = createCollection({
  collectionName: 'NarrationRecordings',
  typeName: 'NarrationRecording',
  schema,

  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex('NarrationRecordings', { postId: 1 }, { unique: true });
    return indexSet;
  },
});

export default NarrationRecordings;
