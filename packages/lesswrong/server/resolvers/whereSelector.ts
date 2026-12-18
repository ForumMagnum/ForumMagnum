import { mergeWithDefaultViewSelector } from "@/lib/utils/viewUtils";
import { allViews } from "@/lib/views/allViews";
import type { CollectionViewSet } from "@/lib/views/collectionViewSet";
import SelectQuery from "@/server/sql/SelectQuery";
import { getFilterableRelation, type FilterableRelation } from "@/server/vulcan-lib/apollo-server/graphqlTemplates";
import { throwError } from "@/server/vulcan-lib/errors";

export type WhereInput = Record<string, unknown>;

const filterOperators: Record<string, string> = {
  eq: "$eq",
  in: "$in",
  hasAny: "$in",
  gt: "$gt",
  gte: "$gte",
  lt: "$lt",
  lte: "$lte",
};

function isWhereInput(filter: unknown): filter is WhereInput {
  return typeof filter === "object" && filter !== null;
}

function getCondition(fieldName: string, operator: string, operand: unknown): MongoSelector<DbObject> {
  if (operand === null) {
    throwError({ id: `where.${fieldName}.${operator} can't be null`, noSentryCapture: true });
  }
  if (operator === "isNull") {
    return { [fieldName]: { $exists: !operand } };
  }
  return { [fieldName]: { [filterOperators[operator]]: operand } };
}

async function getRelationCondition(
  { collection, localField, foreignField }: FilterableRelation,
  where: WhereInput,
  context: ResolverContext,
): Promise<MongoSelector<DbObject>> {
  const whereSelector = await getWhereSelector(collection, where, context);
  const viewSet: CollectionViewSet<CollectionNameString, any> = allViews[collection];
  const selector = await mergeWithDefaultViewSelector(viewSet, whereSelector, context);
  const relatedDocuments = new SelectQuery(context[collection].getTable(), selector, { projection: { _id: 0, [foreignField]: 1 } });
  return { [localField]: { $in: relatedDocuments } };
}

async function getFieldConditions(
  collectionName: CollectionNameString,
  fieldName: string,
  filter: unknown,
  context: ResolverContext,
): Promise<MongoSelector<DbObject>[]> {
  if (typeof filter === "boolean") {
    return [{ [fieldName]: filter }];
  }
  if (!isWhereInput(filter)) {
    throwError({ id: `where.${fieldName} can't be null`, noSentryCapture: true });
  }
  const relation = getFilterableRelation(collectionName, fieldName);
  if (relation) {
    return [await getRelationCondition(relation, filter, context)];
  }
  return Object.entries(filter).map(([operator, operand]) => getCondition(fieldName, operator, operand));
}

export async function getWhereSelector(
  collectionName: CollectionNameString,
  where: WhereInput,
  context: ResolverContext,
): Promise<MongoSelector<DbObject>> {
  const conditions = await Promise.all(
    Object.entries(where).map(([fieldName, filter]) => getFieldConditions(collectionName, fieldName, filter, context))
  );
  return conditions.length ? { $and: conditions.flat() } : {};
}
