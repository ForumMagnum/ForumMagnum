import schema from '@/lib/collections/narrationEpisodeLegacyGuids/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const NarrationEpisodeLegacyGuids: NarrationEpisodeLegacyGuidsCollection = createCollection({
  collectionName: 'NarrationEpisodeLegacyGuids',
  typeName: 'NarrationEpisodeLegacyGuid',
  schema,

  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex('NarrationEpisodeLegacyGuids', { postId: 1, source: 1 }, { unique: true });
    return indexSet;
  },
});

export default NarrationEpisodeLegacyGuids;
