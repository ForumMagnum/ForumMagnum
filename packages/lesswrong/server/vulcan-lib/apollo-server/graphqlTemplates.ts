import type { SchemaGraphQLFieldDescription, SchemaGraphQLFieldArgument } from './initGraphQL';
import { collectionNameToTypeName } from '@/lib/generated/collectionTypeNames';
import { getSchema } from '@/lib/schema/allSchemas';
import { isIdResolverSingle } from '@/lib/utils/schemaUtils';
import { userCanReadFieldOnAllDocuments } from '@/lib/vulcan-users/permissions';

// version that does not make any fields required
const fieldTemplate = ({ name, type, args, directive, description, required }: SchemaGraphQLFieldDescription, indentation = '') =>
  `${description ?  `${indentation}# ${description}\n` : ''}${indentation}${name}${getArguments(args)}: ${type} ${directive ? directive : ''}`;

const convertToGraphQL = (fields: SchemaGraphQLFieldDescription[], indentation: string) => {
  return fields.length > 0 ? fields.map(f => fieldTemplate(f, indentation)).join('\n') : '';
};

const arrayToGraphQL = (fields: SchemaGraphQLFieldArgument[]) => fields.map(f => `${f.name}: ${f.type}`).join(', ');

/*

For backwards-compatibility reasons, args can either be a string or an array of objects

*/
const getArguments = (args: string|SchemaGraphQLFieldArgument[]|null|undefined) => {
  if (Array.isArray(args) && args.length > 0) {
    return `(${arrayToGraphQL(args)})`;
  } else if (typeof args === 'string') {
    return `(${args})`;
  } else {
    return '';
  }
};

// get GraphQL type for a given schema and field name
const getGraphQLType = <N extends CollectionNameString>(
  graphql: GraphQLFieldSpecification<N>,
  isInput = false,
) => {
  if (isInput && 'inputType' in graphql && graphql.inputType) {
    return graphql.inputType;
  }

  return graphql.outputType;
};

export function isGraphQLField(field: [string, GraphQLFieldSpecification<CollectionNameString> | undefined]): field is [string, GraphQLFieldSpecification<CollectionNameString>] {
  const [_, graphql] = field;
  if (!graphql) return false;

  return !!graphql.canRead?.length || !!graphql.canCreate?.length || !!graphql.canUpdate?.length || !!graphql.forceIncludeInExecutableSchema;
}

export function getAllGraphQLFields(schema: SchemaType<CollectionNameString>, padding = '    ') {
  return `{\n${getAllGraphQLFieldsWithoutBraces(schema, padding)}\n}`;
}

export function getAllGraphQLFieldsWithoutBraces(schema: SchemaType<CollectionNameString>, padding = '    ') {
  const fieldDescriptions = Object.entries(schema)
    .map(([fieldName, fieldSpec]) => [fieldName, fieldSpec.graphql] as const)
    .filter(isGraphQLField)
    .map(([fieldName, fieldGraphql]) => {
      const fieldType = getGraphQLType(fieldGraphql);

      return {
        description: '',
        name: fieldName,
        type: fieldType,
        args: fieldGraphql.arguments ?? [],
      };
    });

  if (fieldDescriptions.length === 0) {
    throw new Error('No graphql fields found');
  }

  return convertToGraphQL(fieldDescriptions, padding);
}

export function getCreatableGraphQLFields(schema: SchemaType<CollectionNameString>, padding = '    ') {
  return `{\n${getCreatableGraphQLFieldsWithoutBraces(schema, padding)}\n}`;
}

export function getCreatableGraphQLFieldsWithoutBraces(schema: SchemaType<CollectionNameString>, padding = '    ') {
  const fieldDescriptions = Object.entries(schema)
    .map(([fieldName, fieldSpec]) => [fieldName, fieldSpec.graphql] as const)
    .filter((field): field is [string, GraphQLFieldSpecification<CollectionNameString>] => !!field[1]?.canCreate?.length)
    .map(([fieldName, fieldGraphql]) => {
      const inputFieldType = getGraphQLType(fieldGraphql, true);

      return {
        name: fieldName,
        type: inputFieldType,
      };
    });

  if (fieldDescriptions.length === 0) {
    throw new Error('No creatable fields found');
  }
  return convertToGraphQL(fieldDescriptions, padding);
}

export function getUpdatableGraphQLFields(schema: SchemaType<CollectionNameString>, padding = '    ') {
  return `{\n${getUpdatableGraphQLFieldsWithoutBraces(schema, padding)}\n}`;
}

export function getUpdatableGraphQLFieldsWithoutBraces(schema: SchemaType<CollectionNameString>, padding = '    ') {
  const fieldDescriptions = Object.entries(schema)
    .map(([fieldName, fieldSpec]) => [fieldName, fieldSpec.graphql] as const)
    .filter((field): field is [string, GraphQLFieldSpecification<CollectionNameString>] => !!field[1]?.canUpdate?.length)
    .map(([fieldName, fieldGraphql]) => {
      const inputFieldType = getGraphQLType(fieldGraphql, true);

      // Fields should not be required for updates
      const updateFieldType = (typeof inputFieldType === 'string' && inputFieldType.endsWith('!'))
        ? inputFieldType.slice(0, -1)
        : inputFieldType;

      return {
        name: fieldName,
        type: updateFieldType,
      };
    });

  if (fieldDescriptions.length === 0) {
    throw new Error('No updatable fields found');
  }
  return convertToGraphQL(fieldDescriptions, padding);
}

const filterInputTypes: Record<string, string> = {
  'VARCHAR': 'StringFilterInput',
  'TEXT': 'StringFilterInput',
  'VARCHAR[]': 'StringArrayFilterInput',
  'TEXT[]': 'StringArrayFilterInput',
  'INTEGER': 'IntFilterInput',
  'DOUBLE PRECISION': 'FloatFilterInput',
  'TIMESTAMPTZ': 'DateFilterInput',
  'BOOL': 'Boolean',
};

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

function getFilterInputType(collectionName: CollectionNameString, fieldName: string, { database }: CollectionFieldSpecification<CollectionNameString>) {
  const relation = getFilterableRelation(collectionName, fieldName);
  if (relation) {
    return `${collectionNameToTypeName[relation.collection]}WhereInput`;
  }
  const filterInputType = database && filterInputTypes[database.type.replace(/\(\d+\)/, '')];
  if (!filterInputType) {
    throw new Error(`${collectionName}.${fieldName} can't be filterable: it has to be a database column of a supported type`);
  }
  return filterInputType;
}

export function getFilterableGraphQLFields(collectionName: CollectionNameString, padding = '    ') {
  const fieldDescriptions = Object.entries(getSchema(collectionName))
    .filter(([_fieldName, fieldSpec]) => fieldSpec.graphql?.filterable)
    .map(([fieldName, fieldSpec]) => ({
      name: fieldName,
      type: getFilterInputType(collectionName, fieldName, fieldSpec),
    }));

  return `{\n${convertToGraphQL(fieldDescriptions, padding)}\n}`;
}

function isSortableField(collectionName: CollectionNameString, fieldName: string, { database, graphql }: CollectionFieldSpecification<CollectionNameString>) {
  if (!graphql?.sortable) {
    return false;
  }
  if (database?.nullable !== false || !userCanReadFieldOnAllDocuments(null, graphql.canRead)) {
    throw new Error(`${collectionName}.${fieldName} can't be sortable: it has to be a non-null database column that guests can read on every document`);
  }
  return true;
}

export function getSortableGraphQLFields(collectionName: CollectionNameString, padding = '    ') {
  const fieldNames = Object.entries(getSchema(collectionName))
    .filter(([fieldName, fieldSpec]) => isSortableField(collectionName, fieldName, fieldSpec))
    .map(([fieldName]) => `${padding}${fieldName}`);

  return `{\n${fieldNames.join('\n')}\n}`;
}
