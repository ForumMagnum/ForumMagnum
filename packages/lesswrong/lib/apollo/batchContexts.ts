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

/**
 * For mutations that only record what the user did, and that they do often
 * enough for it to be worth collecting several. Don't use this for queries:
 * apollo makes an identical query, which might be urgent, wait for this one.
 */
export const eventRecordingContext: StreamingGraphQLHttpLinkContextOptions = {
  maxBatchWaitMs: 10_000,
  useBeaconWhenPageHides: true,
};
