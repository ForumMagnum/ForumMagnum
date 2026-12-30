import React, { useCallback } from 'react';
import ArrowUpwardIcon from '@/lib/vendor/@material-ui/icons/src/ArrowUpward';
import ArrowDownwardIcon from '@/lib/vendor/@material-ui/icons/src/ArrowDownward';
import UnfoldLessIcon from '@/lib/vendor/@material-ui/icons/src/UnfoldLess';
import type { OverflowNavResult } from './OverflowNavObserverContext'
import classNames from 'classnames';
import { useTracking } from '../../lib/analyticsEvents';

// would be nice to have hover effect, but it gets stuck as applied which is worse than not having it
const BUTTON_CLASSES = "flex size-9 cursor-pointer items-center justify-center rounded-[40%] bg-panel-tooltip-background2 text-always-white opacity-40 transition-opacity duration-500 dark:bg-grey-400 dark:opacity-80";

interface Props {
  nav: OverflowNavResult;
  onCollapse?: () => void;
  // slightly different styles for comments
  applyCommentStyle?: boolean;
}

export const OverflowNavButtons = ({ nav, onCollapse, applyCommentStyle }: Props) => {
  const { showUp, showDown, scrollToTop: onTop, scrollToBottom: onBottom } = nav;
  const { captureEvent } = useTracking();

  const handleCollapse = useCallback(() => {
    captureEvent("overflowNavCollapseClicked");
    onCollapse?.();
    onTop();
  }, [onCollapse, onTop, captureEvent]);

  const handleScrollToTop = useCallback(() => {
    captureEvent("overflowNavUpClicked");
    onTop();
  }, [onTop, captureEvent]);

  const handleScrollToBottom = useCallback(() => {
    captureEvent("overflowNavDownClicked");
    onBottom();
  }, [onBottom, captureEvent]);

  const containerClass = classNames(
    showUp && !showDown ? "absolute bottom-0 max-md:bottom-6" : "sticky bottom-32 float-right -mr-16 max-md:-mr-1 max-md:w-fit",
    showUp && !showDown && !applyCommentStyle && "-right-12 max-md:right-3",
    /* unfortunate to need to adjust between post and comment items,
    but better than having to force containing components to be structured exactly the same */
    showUp && !showDown && applyCommentStyle && "-right-16 max-md:-right-1",
  );

  return (
    <div className={classNames("z-overflow-nav-buttons flex flex-col gap-2", containerClass)}>
      {onCollapse && <div onClick={handleCollapse} className={BUTTON_CLASSES}>
        <UnfoldLessIcon />
      </div>}
      <div onClick={handleScrollToTop} className={classNames(
        BUTTON_CLASSES,
        !showUp && "pointer-events-none opacity-0!",
      )}>
        <ArrowUpwardIcon className="text-[20px]" />
      </div>
      <div onClick={handleScrollToBottom} className={classNames(
        BUTTON_CLASSES,
        !showDown && "pointer-events-none opacity-0!",
      )}>
        <ArrowDownwardIcon className="text-[20px]" />
      </div>
    </div>
  );
};

export default OverflowNavButtons;
