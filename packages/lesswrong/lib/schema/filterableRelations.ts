import { getSchema } from '@/lib/schema/allSchemas';
import { isIdResolverSingle } from '@/lib/utils/schemaUtils';

export interface FilterableRelation {
  collection: CollectionNameString,
  localField: string,
  foreignField: string,
}

function getReferenceRelation(collectionName: CollectionNameString, fieldName: string, { foreignCollectionName, foreignFieldName }: FilterableReference): FilterableRelation {
  if (getSchema(foreignCollectionName)[foreignFieldName]?.database?.foreignKey !== collectionName) {
    throw new Error(`${collectionName}.${fieldName} can't be filterable: ${foreignCollectionName}.${foreignFieldName} isn't a foreign key to ${collectionName}`);
  }
  return { collection: foreignCollectionName, localField: '_id', foreignField: foreignFieldName };
}

export function getFilterableRelation(collectionName: CollectionNameString, fieldName: string): FilterableRelation | undefined {
  const { graphql } = getSchema(collectionName)[fieldName];
  if (!graphql?.resolver) {
    return undefined;
  }
  if (typeof graphql.filterable === 'object') {
    return getReferenceRelation(collectionName, fieldName, graphql.filterable);
  }
  if (isIdResolverSingle(graphql.resolver)) {
    return { collection: graphql.resolver.foreignCollectionName, localField: graphql.resolver.fieldName, foreignField: '_id' };
  }
  throw new Error(`${collectionName}.${fieldName} can't be filterable: its resolver has to come from generateIdResolverSingle, or it has to name the field that refers to ${collectionName}`);
}
