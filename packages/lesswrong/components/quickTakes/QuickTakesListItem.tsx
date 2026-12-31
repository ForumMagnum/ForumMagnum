import React, { useCallback, useState } from "react";
import { useTracking } from "../../lib/analyticsEvents";
import { isFriendlyUI } from "../../themes/forumTheme";
import classNames from "classnames";
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import LWQuickTakesCollapsedListItem from "./LWQuickTakesCollapsedListItem";
import { NoSideItems } from '../contents/SideItems';
import AnimatedExpansion from '../common/AnimatedExpansion';

const QuickTakesListItem = ({quickTake, linesToDisplay=2}: {
  quickTake: FrontpageShortformComments,
  linesToDisplay?: number,
}) => {
  const {captureEvent} = useTracking();
  const [expanded, setExpanded] = useState(false);

  const wrappedSetExpanded = useCallback((value: boolean) => {
    setExpanded(value);
    captureEvent(value ? "shortformItemExpanded" : "shortformItemCollapsed");
  }, [captureEvent]);

  const expandedComment = expanded && (
    <div className={classNames(
      "relative [&_.comments-node-root]:mb-2 [&_.comments-node-root]:pt-0",
      // This is to cause the "scroll to parent" sidebar to be positioned with respect to the top-level comment node, rather than the entire section
      "[&_.comments-node-root]:relative",
    )}>
      <CommentPool
        treeOptions={{
          post: quickTake.post ?? undefined,
          showCollapseButtons: isFriendlyUI(),
          onToggleCollapsed: () => wrappedSetExpanded(!expanded),
        }}
        comments={[quickTake]}
        loadReplies="all"
        getInitialStates={standardInitialStates({ forceUnCollapsed: true })}
      />
    </div>
  );

  const collapsedComment = (
    <div className={classNames(expanded && "hidden")}>
      <LWQuickTakesCollapsedListItem quickTake={quickTake} setExpanded={wrappedSetExpanded} linesToDisplay={linesToDisplay} />
    </div>
  );

  return <AnimatedExpansion expanded={expanded}>
    {expandedComment}
    <NoSideItems>
      {collapsedComment}
    </NoSideItems>
  </AnimatedExpansion>;
}

export default QuickTakesListItem;
