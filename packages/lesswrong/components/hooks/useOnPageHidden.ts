import { useEffectEvent, useLayoutEffect } from 'react';

// One document listener for all subscribers: a long comment thread has thousands
// of hover targets, and adding N listeners for one event takes O(N^2).
const callbacks = new Set<() => void>();

function onVisibilityChange() {
  if (document.visibilityState !== 'hidden') return;
  for (const callback of [...callbacks]) callback();
}

function subscribe(callback: () => void) {
  if (callbacks.size === 0) document.addEventListener('visibilitychange', onVisibilityChange);
  callbacks.add(callback);
  return () => {
    callbacks.delete(callback);
    if (callbacks.size === 0) document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

/**
 * Calls back when the browser hides the page: a link opened another app or tab
 * on top of it, or left it for another site.
 */
export function useOnPageHidden(callback: () => void) {
  const onHidden = useEffectEvent(callback);
  useLayoutEffect(() => subscribe(() => onHidden()), []);
}
