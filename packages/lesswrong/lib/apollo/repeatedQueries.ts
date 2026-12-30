export interface GraphqlHttpRequestBody {
  operationName?: string | null;
  query: string;
  variables?: Record<string, unknown> | null;
  extensions?: Record<string, unknown> | null;
}

interface RepeatedQueryReference {
  /** Index in the batch of the first operation that has the same query */
  sameQueryAs: number;
}

export type BatchedGraphqlHttpRequestBody = GraphqlHttpRequestBody | (Omit<GraphqlHttpRequestBody, "query"> & RepeatedQueryReference);

/**
 * A batch of GraphQL operations often has the same query many times, with
 * different variables (eg one for each item in a list). Browsers don't compress
 * the requests they send, so this leaves out the text of all but the first copy
 * of each query. /api/streamGraphql puts it back with `restoreRepeatedQuery`.
 */
export function omitRepeatedQueries<T extends { query?: string }>(batch: T[]): (T | (Omit<T, "query"> & RepeatedQueryReference))[] {
  return batch.map((operation, index) => {
    const { query, ...operationWithoutQuery } = operation;
    const firstIndex = batch.findIndex((other) => other.query === query);
    return firstIndex === index ? operation : { ...operationWithoutQuery, sameQueryAs: firstIndex };
  });
}

export function restoreRepeatedQuery(operation: BatchedGraphqlHttpRequestBody, batch: BatchedGraphqlHttpRequestBody[]): GraphqlHttpRequestBody {
  if (!("sameQueryAs" in operation)) return operation;

  const { sameQueryAs, ...operationWithoutQuery } = operation;
  const firstOperation = batch[sameQueryAs];
  if (!firstOperation || "sameQueryAs" in firstOperation) {
    throw new Error(`Operation refers to the query of operation ${sameQueryAs} in the same batch, which doesn't have one`);
  }
  return { ...operationWithoutQuery, query: firstOperation.query };
}
