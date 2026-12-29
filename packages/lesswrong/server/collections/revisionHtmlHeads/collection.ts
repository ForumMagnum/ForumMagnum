import schema from '@/lib/collections/revisionHtmlHeads/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const RevisionHtmlHeads: RevisionHtmlHeadsCollection = createCollection({
  collectionName: 'RevisionHtmlHeads',
  typeName: 'RevisionHtmlHead',
  schema,
  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex('RevisionHtmlHeads', { revisionId: 1 }, { unique: true });
    return indexSet;
  },
});

export default RevisionHtmlHeads;
