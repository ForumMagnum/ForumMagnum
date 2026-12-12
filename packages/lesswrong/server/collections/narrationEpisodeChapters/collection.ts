import schema from '@/lib/collections/narrationEpisodeChapters/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const NarrationEpisodeChapters: NarrationEpisodeChaptersCollection = createCollection({
  collectionName: 'NarrationEpisodeChapters',
  typeName: 'NarrationEpisodeChapter',
  schema,

  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex('NarrationEpisodeChapters', { narrationEpisodeId: 1, startMs: 1 });
    return indexSet;
  },
});

export default NarrationEpisodeChapters;
