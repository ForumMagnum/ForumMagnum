import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useTracking } from "../../lib/analyticsEvents";
import { isFriendlyUI } from "../../themes/forumTheme";
import classNames from "classnames";
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import LWQuickTakesCollapsedListItem from "./LWQuickTakesCollapsedListItem";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { NoSideItems } from '../contents/SideItems';
import { usePreloadNearViewport } from '../hooks/usePreloadNearViewport';

const styles = defineStyles("QuickTakesListItem", (theme: ThemeType) => ({
  root: {
    // Include the expanded comment's margins in the animated height.
    display: "flow-root",
  },
  expandedRoot: {
    position: "relative",
    "& .comments-node-root": {
      marginBottom: 8,
      paddingTop: 0,
      // This is to cause the "scroll to parent" sidebar to be positioned with respect to the top-level comment node, rather than the entire section
      position: 'relative',

    },
  },
  hidden: {
    display: 'none',
  },
}));

const QuickTakesListItem = ({quickTake, linesToDisplay=2}: {
  quickTake: FrontpageShortformComments,
  linesToDisplay?: number,
}) => {
  const classes = useStyles(styles);
  const {captureEvent} = useTracking();
  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const heightBeforeExpansionRef = useRef<number|null>(null);
  const { ref: preloadRef, shouldPreload } = usePreloadNearViewport<HTMLDivElement>();

  useLayoutEffect(() => {
    const element = rootRef.current;
    const previousHeight = heightBeforeExpansionRef.current;
    heightBeforeExpansionRef.current = null;
    if (!expanded || !element || previousHeight === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const expandedHeight = element.getBoundingClientRect().height;
    if (expandedHeight <= previousHeight) {
      return;
    }

    const animation = element.animate([
      { height: `${previousHeight}px`, overflow: 'clip' },
      { height: `${expandedHeight}px`, overflow: 'clip' },
    ], { duration: 200, easing: 'ease-out' });

    return () => animation.cancel();
  }, [expanded]);

  const wrappedSetExpanded = useCallback((value: boolean) => {
    if (value && !expanded) {
      heightBeforeExpansionRef.current = rootRef.current?.getBoundingClientRect().height ?? null;
    }
    setExpanded(value);
    captureEvent(value ? "shortformItemExpanded" : "shortformItemCollapsed");
  }, [captureEvent, expanded]);

  // The expanded version is rendered (but hidden) once the quick take is near the viewport, rather than when it's expanded.
  // This is to eliminate a loading spinner (for the child comments) when someone expands a quick take,
  // while avoiding loading every quick take's replies for the large % of users who don't scroll down to them
  const expandedComment = (shouldPreload || expanded) && (
    <div className={classNames(classes.expandedRoot, { [classes.hidden]: !expanded })}>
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
    <div ref={preloadRef} className={classNames({ [classes.hidden]: expanded })}>
      <LWQuickTakesCollapsedListItem quickTake={quickTake} setExpanded={wrappedSetExpanded} linesToDisplay={linesToDisplay} />
    </div>
  );

  return <div ref={rootRef} className={classes.root}>
    <NoSideItems when={!expanded}>
      {expandedComment}
    </NoSideItems>
    <NoSideItems>
      {collapsedComment}
    </NoSideItems>
  </div>;
}

export default QuickTakesListItem;
