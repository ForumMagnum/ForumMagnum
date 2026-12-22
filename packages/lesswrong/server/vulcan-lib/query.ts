/*

Run a GraphQL request from the server with the proper context

*/
import { execute, graphql, validate, type DocumentNode, type ExecutionResult, type GraphQLError, type GraphQLSchema } from 'graphql';
import { createAnonymousContext } from './createContexts';
import { ResultOf, TypedDocumentNode } from '@graphql-typed-document-node/core';
import { EmailContextType } from '../emailComponents/emailContext';
import type { OperationVariables } from '@apollo/client';

function writeGraphQLErrorToStderr(errors: readonly GraphQLError[])
{
  // eslint-disable-next-line no-console
  console.error(`runQuery error: ${errors[0].message}, trace: ${errors[0].stack}`);
  // eslint-disable-next-line no-console
  console.error(JSON.stringify(errors, null, 2));
}

let onGraphQLError = writeGraphQLErrorToStderr;
export function setOnGraphQLError(fn: ((errors: readonly GraphQLError[]) => void)|null)
{
  if (fn)
    onGraphQLError = fn;
  else
    onGraphQLError = writeGraphQLErrorToStderr;
}

const validationErrorsBySchema = new WeakMap<GraphQLSchema, WeakMap<DocumentNode, readonly GraphQLError[]>>();

/**
 * Whether a document is valid depends only on it and the schema, and checking
 * costs about as much as executing a small query, so the result is kept for as
 * long as both objects live. This only helps callers that pass the same
 * document object each time, which queries defined with `gql` do.
 */
function getValidationErrors(schema: GraphQLSchema, document: DocumentNode): readonly GraphQLError[] {
  const cachedForSchema = validationErrorsBySchema.get(schema);
  const errorsByDocument = cachedForSchema ?? new WeakMap<DocumentNode, readonly GraphQLError[]>();
  if (!cachedForSchema) {
    validationErrorsBySchema.set(schema, errorsByDocument);
  }
  const cachedErrors = errorsByDocument.get(document);
  if (cachedErrors) {
    return cachedErrors;
  }
  const errors = validate(schema, document);
  errorsByDocument.set(document, errors);
  return errors;
}

async function executeDocument(schema: GraphQLSchema, document: DocumentNode, contextValue: ResolverContext, variableValues: OperationVariables): Promise<ExecutionResult> {
  const validationErrors = getValidationErrors(schema, document);
  if (validationErrors.length > 0) {
    return { errors: validationErrors };
  }
  return await execute({ schema, document, rootValue: {}, contextValue, variableValues });
}

// note: if no context is passed, default to running requests with full admin privileges
export const runQueryNonThrowing = async <TData extends Record<string, any>, TVariables extends OperationVariables>(query: string | TypedDocumentNode<TData, TVariables>, variables: TVariables = {} as TVariables, context?: Partial<ResolverContext>) => {
  const { getExecutableSchema } = await import('./apollo-server/initGraphQL');

  const executableSchema = getExecutableSchema();
  const queryContext = createAnonymousContext(context);

  // see http://graphql.org/graphql-js/graphql/#graphql
  const result = await (typeof query === 'string'
    ? graphql({
      schema: executableSchema,
      source: query,
      rootValue: {},
      contextValue: queryContext,
      variableValues: variables,
    })
    : executeDocument(executableSchema, query, queryContext, variables)
  ) as ExecutionResult<ResultOf<TypedDocumentNode<TData, TVariables>>>;

  if (result.errors) {
    onGraphQLError(result.errors);
  }

  return result;
};

// note: if no context is passed, default to running requests with full admin privileges
export const runQuery = async <TData extends Record<string, any>, TVariables extends OperationVariables>(query: string | TypedDocumentNode<TData, TVariables>, variables: TVariables = {} as TVariables, context?: Partial<ResolverContext>) => {
  const result = await runQueryNonThrowing(query, variables, context);

  if (result.errors) {
    throw new Error(result.errors?.[0]?.message);
  }

  return result;
};

export const emailUseQuery = <
  TData extends Record<string, any>,
  TVariables extends OperationVariables
>(
  query: TypedDocumentNode<TData, TVariables>,
  options: {
    variables?: TVariables
    emailContext: EmailContextType,
    skip?: boolean
  },
) => {
  if (options.skip) {
    return { data: null, errors: null };
  }

  return runQuery(query, options.variables ?? {}, options.emailContext.resolverContext);
}
