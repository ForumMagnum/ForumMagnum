import { getFilterableRelation, type FilterableRelation } from "@/lib/schema/filterableRelations";
import { mergeWithDefaultViewSelector } from "@/lib/utils/viewUtils";
import { allViews } from "@/lib/views/allViews";
import type { CollectionViewSet } from "@/lib/views/collectionViewSet";
import SelectQuery from "@/server/sql/SelectQuery";
import { runWithStatementTimeout } from "@/server/sqlConnection";
import { throwError } from "@/server/vulcan-lib/errors";
import sum from "lodash/sum";

export type WhereInput = Record<string, unknown>;

const MAX_WHERE_RELATIONS = 10;
const WHERE_STATEMENT_TIMEOUT_SECONDS = 30;
const STATEMENT_TIMEOUT_ERROR_CODE = "57014";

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
  const whereSelector = await getSelector(collection, where, context);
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

async function getSelector(
  collectionName: CollectionNameString,
  where: WhereInput,
  context: ResolverContext,
): Promise<MongoSelector<DbObject>> {
  const fieldConditions = await Promise.all(
    Object.entries(where).map(([fieldName, filter]) => getFieldConditions(collectionName, fieldName, filter, context))
  );
  const conditions = fieldConditions.flat();
  return conditions.length ? { $and: conditions } : {};
}

function countRelations(collectionName: CollectionNameString, where: WhereInput): number {
  return sum(Object.entries(where).map(([fieldName, filter]) => {
    const relation = getFilterableRelation(collectionName, fieldName);
    return relation && isWhereInput(filter) ? 1 + countRelations(relation.collection, filter) : 0;
  }));
}

export async function getWhereSelector(
  collectionName: CollectionNameString,
  where: WhereInput,
  context: ResolverContext,
): Promise<MongoSelector<DbObject>> {
  if (countRelations(collectionName, where) > MAX_WHERE_RELATIONS) {
    throwError({ id: `where can't filter through more than ${MAX_WHERE_RELATIONS} relations`, noSentryCapture: true });
  }
  return getSelector(collectionName, where, context);
}

export async function runWhereQuery<T>(runQuery: () => Promise<T>): Promise<T> {
  try {
    return await runWithStatementTimeout(WHERE_STATEMENT_TIMEOUT_SECONDS * 1000, runQuery);
  } catch (error) {
    if (error.code === STATEMENT_TIMEOUT_ERROR_CODE) {
      throwError({ id: `where query took longer than ${WHERE_STATEMENT_TIMEOUT_SECONDS} seconds`, noSentryCapture: true });
    }
    throw error;
  }
}
