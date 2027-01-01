import { startTransition, useEffect, useState } from "react";

const INITIAL_THREADS = 20;
/** Every step makes the browser redo some layout, so smaller steps than this make the whole thing take a lot longer */
const THREADS_PER_STEP = 60;

/**
 * How many of a pool's threads to render. When a long list of comments arrives
 * after the page has rendered, rendering all of it at once would freeze the
 * page, so this starts with the first few threads and adds the rest in steps,
 * which the page can respond to input between. Threads that are there from the
 * start, as when they're server-rendered, are all rendered right away.
 *
 * If `needsAllThreads`, the rest are added immediately. Once every thread has
 * been rendered, that stays the case.
 */
export function useProgressiveThreadCount(threadCount: number, needsAllThreads: boolean): number {
  const [limit, setLimit] = useState(threadCount > 0 ? Infinity : INITIAL_THREADS);

  if (needsAllThreads && limit !== Infinity) {
    setLimit(Infinity);
  }

  useEffect(() => {
    if (threadCount === 0 || limit === Infinity) {
      return;
    }
    const nextLimit = limit + THREADS_PER_STEP;
    startTransition(() => setLimit(nextLimit >= threadCount ? Infinity : nextLimit));
  }, [threadCount, limit]);

  return Math.min(threadCount, limit);
}
