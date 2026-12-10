import schema from '@/lib/collections/apiRateLimitBuckets/newSchema';
import { createCollection } from '@/lib/vulcan-lib/collections';
import { DatabaseIndexSet } from '@/lib/utils/databaseIndexSet';

export const ApiRateLimitBuckets: ApiRateLimitBucketsCollection = createCollection({
  collectionName: 'ApiRateLimitBuckets',
  typeName: 'ApiRateLimitBucket',
  schema,

  getIndexes: () => {
    const indexSet = new DatabaseIndexSet();
    indexSet.addIndex("ApiRateLimitBuckets", { key: 1 }, { unique: true });
    indexSet.addIndex("ApiRateLimitBuckets", { updatedAt: 1 });
    return indexSet;
  },
});


export default ApiRateLimitBuckets;
