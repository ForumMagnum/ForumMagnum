import { useEffectEvent, useLayoutEffect } from 'react';
import { useLocationStore } from '@/lib/routeUtil';
import { useEventListener } from './useEventListener';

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

  useEventListener('pagehide', reset);
}
