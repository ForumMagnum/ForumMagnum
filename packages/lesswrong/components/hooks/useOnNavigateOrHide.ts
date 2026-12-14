import { useEffect, useEffectEvent, useLayoutEffect } from 'react';
import { useSubscribedLocation } from '@/lib/routeUtil';

const pageHideResets = new Set<() => void>();

function resetAllOnPageHide() {
  for (const reset of pageHideResets) reset();
}

function subscribeToPageHide(reset: () => void) {
  if (pageHideResets.size === 0) {
    window.addEventListener('pagehide', resetAllOnPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
  pageHideResets.add(reset);
  return () => {
    pageHideResets.delete(reset);
    if (pageHideResets.size === 0) {
      window.removeEventListener('pagehide', resetAllOnPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}

function onPageShow(ev: PageTransitionEvent) {
  if (ev.persisted) resetAllOnPageHide();
}

function onVisibilityChange() {
  if (document.visibilityState === 'hidden') resetAllOnPageHide();
}

/**
 * Reset transient UI on URL changes, when Activity hides or restores a page,
 * and when the browser hides the page: leaving it for another site (it may
 * come back from the back-forward cache as it was), another tab or an in-app
 * browser on top of it.
 */
export function useOnNavigateOrHide(reset: () => void) {
  const location = useSubscribedLocation();
  const resetState = useEffectEvent(reset);

  useLayoutEffect(() => {
    // Reset on restoration too: updates scheduled while an Activity is hidden
    // can be deferred. The restored page should paint with its transient UI closed.
    resetState();
    return () => resetState();
  }, [location?.url]);

  useEffect(() => subscribeToPageHide(() => resetState()), []);
}
