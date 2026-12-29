import type { StreamingGraphQLHttpLinkContextOptions } from "./StreamingGraphqlHttpLink";

/**
 * Pass this as the `context` of an operation that isn't urgent, and that's
 * started shortly before others. It waits a little so that it can share a
 * request with them.
 */
export const lowPriorityContext: StreamingGraphQLHttpLinkContextOptions = { batchWait: 250 };

/**
 * For mutations that only record what the user did, and that they do often
 * enough for it to be worth collecting several. Don't use this for queries:
 * apollo makes an identical query, which might be urgent, wait for this one.
 */
export const eventRecordingContext: StreamingGraphQLHttpLinkContextOptions = {
  batchWait: 10_000,
  useBeaconWhenPageHides: true,
};

/**
 * For LWEvents. This only waits a little, because a post-view event is what
 * marks a post as read, which other tabs should soon show.
 */
export const lwEventContext: StreamingGraphQLHttpLinkContextOptions = {
  ...lowPriorityContext,
  useBeaconWhenPageHides: true,
};
