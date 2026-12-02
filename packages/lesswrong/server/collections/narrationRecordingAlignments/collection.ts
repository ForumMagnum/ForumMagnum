import schema from '@/lib/collections/narrationRecordingAlignments/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const NarrationRecordingAlignments: NarrationRecordingAlignmentsCollection = createCollection({
  collectionName: 'NarrationRecordingAlignments',
  typeName: 'NarrationRecordingAlignment',
  schema,

  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex(
      'NarrationRecordingAlignments',
      { narrationRecordingId: 1, narrationScriptId: 1 },
      { unique: true, name: "NarrationRecordingAlignments_recording_script" },
    );
    return indexSet;
  },
});

export default NarrationRecordingAlignments;
