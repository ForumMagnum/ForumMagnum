import React, { CSSProperties, useRef, useState } from 'react'
import MoreHorizIcon from '@/lib/vendor/@material-ui/icons/src/MoreHoriz';
import MoreVertIcon from '@/lib/vendor/@material-ui/icons/src/MoreVert';
import { useTracking } from '../../../lib/analyticsEvents';
import type { Placement as PopperPlacementType } from "popper.js"
import { useIsAboveBreakpoint } from '../../hooks/useScreenWidth';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import PopperCard from "../../common/PopperCard";
import PostActions from "./PostActions";
import LWClickAwayListener from "../../common/LWClickAwayListener";
import { FeedPostMetaInfo } from '../../ultraFeed/ultraFeedTypes';

const styles = defineStyles("PostActionsButton", (theme: ThemeType) => ({
  root: {
    cursor: "pointer",
    "@media print": {
      display: "none",
    },
  },
  icon: {
    verticalAlign: 'middle',
    cursor: "pointer",
  },
  popper: {
    position: "relative",
    zIndex: theme.zIndexes.postItemMenu
  },
}));

interface PostActionsComponentProps {
  post: PostsList | SunshinePostsList;
  closeMenu: () => void;
  includeBookmark?: boolean;
  onSeeLess?: () => void;
  isSeeLessMode?: boolean;
  postMetaInfo?: FeedPostMetaInfo;
}

const PostActionsButton = ({post, vertical, popperGap, autoPlace, placement, flip, includeBookmark=true, onSeeLess, isSeeLessMode, className, iconClassName, renderTrigger, ActionsComponent, postMetaInfo}: {
  post: PostsList|SunshinePostsList,
  vertical?: boolean,
  popperGap?: number,
  autoPlace?: boolean,
  placement?: PopperPlacementType,
  flip?: boolean,
  includeBookmark?: boolean,
  onSeeLess?: () => void;
  isSeeLessMode?: boolean;
  className?: string,
  iconClassName?: string,
  renderTrigger?: (open: boolean, toggle: () => void) => React.ReactNode,
  ActionsComponent?: React.ComponentType<PostActionsComponentProps>,
  postMetaInfo?: FeedPostMetaInfo,
}) => {
  const classes = useStyles(styles);
  const anchorEl = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const {captureEvent} = useTracking();

  // This is fine with SSR because the popper will only be rendered after use
  // interaction
  const isDesktopWatched = useIsAboveBreakpoint('xl');

  const popperPlacement: PopperPlacementType = placement ?? (isDesktopWatched || !autoPlace ? 'right-start' : 'left-start');
  let gapStyle: CSSProperties | undefined
  if (popperGap) {
    switch (popperPlacement.split('-')[0]) {
      case 'top':
        gapStyle = {marginBottom: popperGap}
        break;
      case 'bottom':
        gapStyle = {marginTop: popperGap}
        break;
      case 'right':
        gapStyle = {marginLeft: popperGap}
        break;
      case 'left':
        gapStyle = {marginRight: popperGap}
        break;
    }
  }

  const handleSetOpen = (open: boolean) => {
    captureEvent("tripleDotClick", {open, itemType: "post", postId: post._id})
    setIsOpen(open);
  }

  const toggle = () => handleSetOpen(!isOpen);
  const Icon = vertical ? MoreVertIcon : MoreHorizIcon
  const MenuComponent = ActionsComponent ?? PostActions;
  return <div className={classNames(classes.root, className)}>
    <div ref={anchorEl}>
      {renderTrigger
        ? renderTrigger(isOpen, toggle)
        : <Icon className={classNames(classes.icon, iconClassName)} onClick={toggle}/>}
    </div>
    <PopperCard
      open={isOpen}
      anchorEl={anchorEl.current}
      placement={popperPlacement}
      allowOverflow={!placement}
      flip={flip}
      style={gapStyle}
    >
      {/*FIXME: ClickAwayListener doesn't handle portals correctly, which winds up making submenus inoperable. But we do still need clickaway to close.*/}
      <LWClickAwayListener onClickAway={() => handleSetOpen(false)}>
        <MenuComponent post={post} closeMenu={() => handleSetOpen(false)} includeBookmark={includeBookmark} onSeeLess={onSeeLess} isSeeLessMode={isSeeLessMode} postMetaInfo={postMetaInfo} />
      </LWClickAwayListener>
    </PopperCard>
  </div>
}


export default PostActionsButton;



