import schema from '@/lib/collections/narrationEpisodes/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const NarrationEpisodes: NarrationEpisodesCollection = createCollection({
  collectionName: 'NarrationEpisodes',
  typeName: 'NarrationEpisode',
  schema,

  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex('NarrationEpisodes', { postId: 1 }, { unique: true });
    return indexSet;
  },
});

export default NarrationEpisodes;
