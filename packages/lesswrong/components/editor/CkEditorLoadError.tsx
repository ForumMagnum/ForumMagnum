import React from 'react';

/**
 * Shown in place of a CkEditor instance that failed to initialize (eg because
 * it couldn't get a CkEditor cloud services token), which would otherwise
 * just be silently missing.
 */
export const CkEditorLoadError = ({error}: {error: Error}) => {
  return <div className="rounded-[4px] bg-warning-translucent p-3 type-comment text-[13px] text-normal">
    The editor failed to load. Try reloading the page.
    <div className="mt-1 text-[11px] text-dim">{error.message}</div>
  </div>
}
