import type { StreamingGraphQLHttpLinkContextOptions } from "./StreamingGraphqlHttpLink";

/**
 * Pass this as the `context` of a query that the page is waiting for. It's sent
 * without waiting for other operations, but along with those that were started
 * by the same render.
 */
export const highPriorityContext: StreamingGraphQLHttpLinkContextOptions = { maxBatchWaitMs: 0 };

/**
 * Pass this as the `context` of an operation that isn't urgent, and that's
 * started shortly before others. It waits a little so that it can share a
 * request with them.
 */
export const lowPriorityContext: StreamingGraphQLHttpLinkContextOptions = { maxBatchWaitMs: 250 };
