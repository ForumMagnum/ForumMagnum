import schema from '@/lib/collections/libraryReadingListItems/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const LibraryReadingListItems: LibraryReadingListItemsCollection = createCollection({
  collectionName: 'LibraryReadingListItems',
  typeName: 'LibraryReadingListItem',
  schema,

  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex('LibraryReadingListItems', { userId: 1, itemId: 1 }, { unique: true });
    return indexSet;
  },
});


export default LibraryReadingListItems;
