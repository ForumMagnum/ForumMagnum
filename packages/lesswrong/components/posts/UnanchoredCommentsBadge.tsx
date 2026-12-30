import React, { useContext } from "react";
import { InlineCommentsPanelContext } from "../common/sharedContexts";

/**
 * Badge for the editor's comments-panel toggle, showing how many comment
 * threads aren't attached to any text in the document (and so can only be
 * seen by opening the panel). The containing button must be position:relative.
 */
const UnanchoredCommentsBadge = () => {
  const { unanchoredCommentCount } = useContext(InlineCommentsPanelContext);
  if (unanchoredCommentCount <= 0) {
    return null;
  }
  return <span className="pointer-events-none absolute -top-[5px] -right-[5px] h-4 min-w-4 rounded-[8px] bg-primary-main px-1 py-0 text-center type-comment text-[10px] leading-4 font-semibold text-always-white shadow-[0_0_0_2px_var(--lw-background-color-panel-default)]">
    {unanchoredCommentCount}
  </span>;
}

export default UnanchoredCommentsBadge;
