import React from 'react';
import { defineStyles, useStyles } from '../hooks/useStyles';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import LWTooltip from '../common/LWTooltip';
import Headroom from '@/lib/react-headroom';
import PostActionsButton from '../dropdowns/posts/PostActionsButton';
import { usePostsPageContext } from './PostsPage/PostsPageContext';
import { NARRATION_PLAYER_DOCKED_CLASS } from '../narration/narrationPlayerLayout';
import { breakpoints } from '@/lib/breakpoints';

export const POSTS_BOTTOM_BAR_HEIGHT = 44;

/**
 * A custom property that's 1 on the body while the bottom bar is on screen,
 * and otherwise unset. Something that sits on top of the bottom bar uses it to
 * move up and down as the bar slides in and out.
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
  root: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    backgroundColor: theme.palette.background.pageActiveAreaBackground,
    boxShadow: `0 -0.5px 0 ${theme.palette.greyAlpha(0.16)}`,
    color: theme.palette.text.normal,
    [breakpoints.up('sm')]: {
      display: 'none',
    },
    [`body.${NARRATION_PLAYER_DOCKED_CLASS} &`]: {
      boxShadow: 'none',
    },
    '@media print': {
      display: 'none',
    },
  },
  button: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    width: '100%',
    height: POSTS_BOTTOM_BAR_HEIGHT,
    padding: 0,
    border: 0,
    background: 'none',
    color: 'inherit',
    cursor: 'pointer',
    '& svg': {
      width: 23,
      height: 23,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.85,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    '&:focus-visible': {
      outline: '2px solid currentColor',
      outlineOffset: -3,
    },
  },
  comments: {
    '& svg': {
      width: 21,
      height: 21,
      transform: 'translateY(1px)',
    },
  },
  commentCount: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 15,
    lineHeight: 1,
    fontVariantNumeric: 'lining-nums',
    color: theme.palette.text.slightlyDim2,
  },
}));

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
        height={POSTS_BOTTOM_BAR_HEIGHT}
        className={classes.headroom}
        pinStart={-999999} // In contrast to the header where we want to switch postion from fixed to relative, doing this for the bottom bar would make it disappear since it is no longer fixed to the viewport. -999999 prevents this.
      >
        <nav className={classes.root} aria-label="Post navigation">
          <LWTooltip title="Back" placement="top" disabledOnMobile>
            <button type="button" className={classes.button} aria-label="Back" onClick={handleBackClick}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.5 12h-17m7.2-7.2L3.5 12l7.2 7.2" />
              </svg>
            </button>
          </LWTooltip>
          <LWTooltip title="Scroll to top" placement="top" disabledOnMobile>
            <button type="button" className={classes.button} aria-label="Scroll to top" onClick={handleScrollToTop}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 3.5h16M12 21V8m-6 6 6-6 6 6" />
              </svg>
            </button>
          </LWTooltip>
          <LWTooltip title="Comments" placement="top" disabledOnMobile>
            <button
              type="button"
              className={`${classes.button} ${classes.comments}`}
              aria-label={post?.commentCount == null ? 'Comments' : `Comments (${post.commentCount})`}
              onClick={handleCommentsClick}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 3.5h12a3.7 3.7 0 0 1 3.7 3.7v7.1A3.7 3.7 0 0 1 18 18h-1v3.5L12 18H6a3.7 3.7 0 0 1-3.7-3.7V7.2A3.7 3.7 0 0 1 6 3.5Z" />
              </svg>
              {post?.commentCount != null && <span className={classes.commentCount}>{post.commentCount}</span>}
            </button>
          </LWTooltip>
          {post && (
            <PostActionsButton post={post} placement="top-end" renderTrigger={(open, toggle) => (
              <button type="button" className={classes.button} aria-label="More post actions" aria-expanded={open} onClick={toggle}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9.5" />
                  <g stroke="none" fill="currentColor">
                    <circle cx="7.4" cy="12" r="1.22" />
                    <circle cx="12" cy="12" r="1.22" />
                    <circle cx="16.6" cy="12" r="1.22" />
                  </g>
                </svg>
              </button>
            )} />
          )}
        </nav>
      </Headroom>
    </AnalyticsContext>
  );
};

export default PostsBottomBar;

