import { useEffectEvent, useLayoutEffect } from 'react';
import { useLocationStore } from '@/lib/routeUtil';

// One window listener for all subscribers: a long comment thread has thousands
// of hover targets, and adding N listeners for one event takes O(N^2).
const pageHideResets = new Set<() => void>();

function resetAllOnPageHide() {
  for (const reset of [...pageHideResets]) reset();
}

function subscribeToPageHide(reset: () => void) {
  if (pageHideResets.size === 0) window.addEventListener('pagehide', resetAllOnPageHide);
  pageHideResets.add(reset);
  return () => {
    pageHideResets.delete(reset);
    if (pageHideResets.size === 0) window.removeEventListener('pagehide', resetAllOnPageHide);
  };
}

/**
 * Reset transient UI on URL changes, when Activity hides or restores a page,
 * and when the browser leaves the page, which may come back from the
 * back-forward cache as it was.
 */
export function useOnNavigateOrHide(reset: () => void) {
  const locationStore = useLocationStore();
  const resetState = useEffectEvent(reset);

  useLayoutEffect(() => {
    // Reset on restoration too: updates scheduled while an Activity is hidden
    // can be deferred. The restored page should paint with its transient UI closed.
    resetState();
    if (!locationStore) return () => resetState();
    let url = locationStore.get().url;
    const unsubscribe = locationStore.subscribe(() => {
      const newUrl = locationStore.get().url;
      if (newUrl === url) return;
      url = newUrl;
      resetState();
    });
    return () => {
      unsubscribe();
      resetState();
    };
  }, [locationStore]);

  useLayoutEffect(() => subscribeToPageHide(() => resetState()), []);
}
