import React from 'react';
import { defineStyles, useStyles } from '../hooks/useStyles';
import ForumIcon from '../common/ForumIcon';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import LWTooltip from '../common/LWTooltip';
import Headroom from '@/lib/react-headroom';
import PostActionsButton from '../dropdowns/posts/PostActionsButton';
import { usePostsPageContext } from './PostsPage/PostsPageContext';
import CommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';
import isNumber from 'lodash/isNumber';
import { breakpoints } from '@/lib/breakpoints';

/**
 * A custom property that's 1 on the body while the bottom bar is on screen,
 * and otherwise unset. Something that sits on top of the bottom bar uses it to
 * move up and down as the bar slides in and out. (The bar's height is
 * `--header-height`.)
 */
export const POSTS_BOTTOM_BAR_SHOWN_PROPERTY = "--posts-bottom-bar-shown";

const styles = defineStyles("PostsBottomBar", (theme: ThemeType) => ({
  headroom: {
    [breakpoints.down('xs')]: {
      "body:has(& .headroom--pinned)": {
        [POSTS_BOTTOM_BAR_SHOWN_PROPERTY]: "1",
      },
    },
    // Styles for bottom bar scrolling, provided by react-headroom
    // Adapted from Header implementation for bottom positioning
    "& .headroom": {
      bottom: 0,
      top: "auto",
      left: 0,
      right: 0,
      zIndex: theme.zIndexes.ultrafeedBottomBar,
    },
    "& .headroom--unfixed": {
      position: "relative",
      transform: "translateY(0)",
    },
    "& .headroom--scrolled": {
      transition: "transform 200ms ease-in-out",
    },
    "& .headroom--unpinned": {
      position: "fixed",
      transform: "translateY(100%)", // Move down to hide (opposite of header)
    },
    "& .headroom--pinned": {
      position: "fixed",
      transform: "translateY(0%)",
    },
    // Move bottom bar up when Type III sticky player is visible
    "body.t3a-sticky-player-visible & .headroom": {
      bottom: "var(--header-height)",
    },
  },
}));

const BUTTON_CLASSES = "flex cursor-pointer flex-col items-center justify-center rounded-[4px] px-2.5 py-1 transition-[background-color] duration-200 ease-in-out hover:bg-grey-200";

const PostsBottomBar = () => {
  const classes = useStyles(styles);
  const { captureEvent } = useTracking();
  const postsPageContext = usePostsPageContext();
  const post = postsPageContext?.fullPost ?? postsPageContext?.postPreload ?? null;
  
  const handleBackClick = () => {
    captureEvent('postsBottomBarClicked', { button: 'back' });
    window.history.back();
  };

  const handleScrollToTop = () => {
    captureEvent('postsBottomBarClicked', { button: 'scrollToTop' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCommentsClick = () => {
    captureEvent('postsBottomBarClicked', { button: 'comments' });
    const commentsElement = document.getElementById('comments');
    if (commentsElement) {
      commentsElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <AnalyticsContext pageElementContext="postsBottomBar">
      <Headroom
        disableInlineStyles
        downTolerance={1}
        upTolerance={1}
        height={56}
        className={classes.headroom}
        pinStart={-999999} // In contrast to the header where we want to switch postion from fixed to relative, doing this for the bottom bar would make it disappear since it is no longer fixed to the viewport. -999999 prevents this.
      >
        <div
          // The narration player sits on top of the bar, as part of the same panel.
          // The bar's shadow would draw a line between them, and the player isn't
          // see-through, because it has text in it.
          className="flex h-(--header-height) items-center justify-around bg-page-active-area-background opacity-95 shadow-[0_-2px_8px_--alpha(var(--lw-color-grey-alpha)/10%)] sm:hidden print:hidden [body.narration-player-docked_&]:opacity-100 [body.narration-player-docked_&]:shadow-none"
        >
          <LWTooltip title="Back" placement="top" disabledOnMobile>
            <div className={BUTTON_CLASSES} onClick={handleBackClick}>
              <ForumIcon icon="ArrowForward" className="rotate-180 text-grey-400 [--icon-size:28px]" />
            </div>
          </LWTooltip>

          <LWTooltip title="Scroll to top" placement="top" disabledOnMobile>
            <div className={BUTTON_CLASSES} onClick={handleScrollToTop}>
              <ForumIcon icon="ArrowForward" className="-rotate-90 text-grey-400 [--icon-size:28px]" />
            </div>
          </LWTooltip>

          <LWTooltip title="Comments" placement="top" disabledOnMobile>
            <div className={BUTTON_CLASSES} onClick={handleCommentsClick}>
              <div className="relative top-0.5 flex items-center justify-center">
                <CommentIcon className="size-[34px] text-grey-400" />
                {isNumber(post?.commentCount) && (
                  <div className="absolute top-[40%] right-1/2 translate-x-1/2 -translate-y-1/2 text-[16px] text-always-white lining-nums">
                    {post.commentCount}
                  </div>
                )}
              </div>
            </div>
          </LWTooltip>

          {post && (
            <div className="flex items-center justify-center">
              <PostActionsButton post={post} flip={true} autoPlace={true} iconClassName="text-[36px] text-grey-400" />
            </div>
          )}
        </div>
      </Headroom>
    </AnalyticsContext>
  );
};

export default PostsBottomBar;

