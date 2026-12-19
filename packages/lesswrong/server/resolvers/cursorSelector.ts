import { mergeSelectors } from "@/lib/utils/viewUtils";
import type PgCollection from "@/server/sql/PgCollection";
import { throwError } from "@/server/vulcan-lib/errors";

type SortField = [fieldName: string, direction: number | null];

function getConditionAfter<N extends CollectionNameString>(
  collection: PgCollection<N>,
  [[fieldName, direction], ...laterSortFields]: SortField[],
  document: Record<string, unknown>,
): MongoSelector<DbObject> {
  if (collection.schema[fieldName]?.database?.nullable !== false) {
    throwError({ id: `cursor can't be used when sorting by ${fieldName}`, noSentryCapture: true });
  }
  const value = document[fieldName];
  const isAfter = { [fieldName]: { [direction === 1 ? "$gt" : "$lt"]: value } };
  if (!laterSortFields.length) {
    return isAfter;
  }
  const isNotBefore = { [fieldName]: { [direction === 1 ? "$gte" : "$lte"]: value } };
  return { $and: [isNotBefore, { $or: [isAfter, getConditionAfter(collection, laterSortFields, document)] }] };
}

/**
 * Matches the documents that come after the document with `_id` `cursor` in
 * the given sort order.
 *
 * For a sort by `postedAt` then `_id`, both descending, that is
 * `postedAt < X OR (postedAt = X AND _id < Y)`. This builds
 * `postedAt <= X AND (postedAt < X OR _id < Y)` instead. It matches the same
 * documents, but postgres can only start partway into an index on `postedAt`
 * for the second form. For the first it reads every document before the
 * cursor.
 *
 * The cursor has to be a document that `matchingSelector` matches. Otherwise
 * the results would show where a document that the query can't return (eg a
 * draft) falls in the sort order.
 */
export async function getCursorSelector<N extends CollectionNameString>(
  collection: PgCollection<N>,
  matchingSelector: MongoSelector<ObjectsByCollectionName[N]>,
  sort: MongoSort<DbObject>,
  cursor: string,
): Promise<MongoSelector<DbObject>> {
  const document = await collection.findOne(mergeSelectors(matchingSelector, { $and: [{ _id: cursor }] }));
  if (!document) {
    throwError({ id: "cursor isn't the _id of a document in these results", noSentryCapture: true });
  }
  return getConditionAfter(collection, Object.entries(sort), { ...document });
}
