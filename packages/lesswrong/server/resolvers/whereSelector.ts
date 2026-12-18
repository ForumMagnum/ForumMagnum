import { throwError } from "@/server/vulcan-lib/errors";

type FieldFilter = boolean | StringFilterInput | StringArrayFilterInput | IntFilterInput | FloatFilterInput | DateFilterInput;

export type WhereInput = Record<string, FieldFilter | null>;

const filterOperators: Record<string, string> = {
  eq: "$eq",
  in: "$in",
  hasAny: "$in",
  gt: "$gt",
  gte: "$gte",
  lt: "$lt",
  lte: "$lte",
};

function getCondition(fieldName: string, operator: string, operand: unknown): MongoSelector<DbObject> {
  if (operand === null) {
    throwError({ id: `where.${fieldName}.${operator} can't be null`, noSentryCapture: true });
  }
  return { [fieldName]: { [filterOperators[operator]]: operand } };
}

function getFieldConditions(fieldName: string, filter: FieldFilter | null): MongoSelector<DbObject>[] {
  if (filter === null) {
    throwError({ id: `where.${fieldName} can't be null`, noSentryCapture: true });
  }
  if (typeof filter === "boolean") {
    return [{ [fieldName]: filter }];
  }
  return Object.entries(filter).map(([operator, operand]) => getCondition(fieldName, operator, operand));
}

export function getWhereSelector(where: WhereInput): MongoSelector<DbObject> {
  const conditions = Object.entries(where).flatMap(([fieldName, filter]) => getFieldConditions(fieldName, filter));
  return conditions.length ? { $and: conditions } : {};
}
