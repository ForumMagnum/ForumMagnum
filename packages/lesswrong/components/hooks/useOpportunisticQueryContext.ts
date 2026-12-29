import { useEffect, useState } from "react";
import type { DefaultContext } from "@apollo/client";
import type { StreamingGraphQLHttpLinkContextOptions } from "@/lib/apollo/StreamingGraphqlHttpLink";

interface OpportunisticQuery {
  context: DefaultContext & StreamingGraphQLHttpLinkContextOptions;
  sendNow: () => void;
}

function createOpportunisticQuery(): OpportunisticQuery {
  let sendNow = () => {};
  const sendBatchWhen = new Promise<void>((resolve) => {
    sendNow = resolve;
  });
  return {
    sendNow,
    context: {
      maxBatchWaitMs: Infinity,
      sendBatchWhen,
      // Apollo would make an identical query that's needed right away wait for this one
      queryDeduplication: false,
    },
  };
}

/**
 * Get a `context` for a query that will be needed later, if at all, eg once the
 * user scrolls to something. The query is sent along with the next request that
 * the page makes, or when `isNeeded` becomes true if that's sooner.
 */
export function useOpportunisticQueryContext(isNeeded: boolean) {
  const [{ context, sendNow }] = useState(createOpportunisticQuery);
  useEffect(() => {
    if (isNeeded) sendNow();
  }, [isNeeded, sendNow]);
  return context;
}
