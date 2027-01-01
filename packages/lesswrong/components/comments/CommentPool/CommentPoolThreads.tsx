import React, { useRef } from 'react';
import classNames from 'classnames';
import { TRUNCATION_KARMA_THRESHOLD } from '@/lib/editor/ellipsize';
import { Link } from '@/lib/reactRouterWrapper';
import { breakpoints } from '@/lib/breakpoints';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useCurrentUser } from '@/components/common/withUser';
import LWTooltip from '@/components/common/LWTooltip';
import SettingsButton from '@/components/icons/SettingsButton';
import LoginPopupButton from '@/components/users/LoginPopupButton';
import CommentsNode, { type RootCommentDisplayProps } from '../CommentsNode';
import { useCommentPoolDispatch, useCommentPoolDisplay } from './CommentPoolContext';
import { isTruncatedForCommentCount, POST_COMMENT_COUNT_TRUNCATE_THRESHOLD } from './standardInitialStates';
import { useCommentPoolEffects } from './useCommentPoolEffects';
import { useProgressiveThreadCount } from './useProgressiveThreadCount';
import { offscreenThreadAttribute, useSkipOffscreenThreads } from './useSkipOffscreenThreads';

const styles = defineStyles("CommentPoolThreads", (theme: ThemeType) => ({
  button: {
    color: theme.palette.lwTertiary.main
  },
  threads: {
    '& > *': {
      // Has the browser remember the thread's height, for when it's skipped
      containIntrinsicHeight: 'auto 500px',
    },
    [`& > [${offscreenThreadAttribute}]`]: {
      contentVisibility: 'auto',
    },
  },
  loadingSpacer: {
    minHeight: '100vh',
  },
  expandOptions: {
    fontSize: 14,
    clear: 'both',
    marginTop: 24,
    marginBottom: 10,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    color: theme.palette.grey[600]
  },
  settingsLabel: {
    [breakpoints.down('xs')]: {
      display: "none",
    },
  },
}));

export interface CommentPoolThreadsProps extends RootCommentDisplayProps {
  /** Don't scroll to or expand a comment because the page's URL links to it */
  ignoreUrl?: boolean
}

export const CommentPoolThreads = ({ ignoreUrl = false, ...rootCommentProps }: CommentPoolThreadsProps) => {
  const classes = useStyles(styles);
  const { nodes, treeOptions, totalComments, hasTruncatedComments, isLoadingList, isExpandingAll, revealTarget, focusedComment } = useCommentPoolDisplay();
  useCommentPoolEffects({ ignoreUrl });
  // Scrolling to a comment and searching in the page both need the comments to be on the page
  const renderedThreadCount = useProgressiveThreadCount(nodes.length, isExpandingAll || !!revealTarget || !!focusedComment);
  const threadsRef = useRef<HTMLDivElement>(null);
  useSkipOffscreenThreads(threadsRef, { threadCount: renderedThreadCount, enabled: !isExpandingAll });

  const showTruncationNotice = hasTruncatedComments && isTruncatedForCommentCount(totalComments) && !treeOptions.post?.shortform;

  return <>
    {showTruncationNotice && <TruncationNotice />}
    {/* loadingSpacer makes the comments keep a minimum height while loading a different sorting of them,
        so that the scroll position doesn't move. */}
    <div ref={threadsRef} className={classNames(classes.threads, { [classes.loadingSpacer]: isLoadingList })}>
      {nodes.slice(0, renderedThreadCount).map(node => <CommentsNode
        key={node.comment._id}
        node={node}
        {...rootCommentProps}
      />)}
    </div>
  </>
}

const TruncationNotice = () => {
  const classes = useStyles(styles);
  const { isExpandingAll } = useCommentPoolDisplay();
  const dispatch = useCommentPoolDispatch();
  const expandTooltip = `Posts with at least ${POST_COMMENT_COUNT_TRUNCATE_THRESHOLD} comments automatically truncate replies with less than ${TRUNCATION_KARMA_THRESHOLD} karma. Click or press ⌘F to expand all.`;

  return <div className={classes.expandOptions}>
    <span>
      Some comments are truncated due to high volume. <LWTooltip title={expandTooltip}>
        <a className={!isExpandingAll ? classes.button : undefined} onClick={() => dispatch({ type: "expandAll" })}>(⌘F to expand all)</a>
      </LWTooltip>
    </span>
    <TruncationSettingsButton/>
  </div>
}

const TruncationSettingsButton = () => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();

  return currentUser
    ? <LWTooltip title="Go to your settings page to update your Comment Truncation Options">
        <Link to="/account">
          <SettingsButton label={
            <span className={classes.settingsLabel}>
              Change default truncation settings
            </span>
          }/>
        </Link>
      </LWTooltip>
    : <LoginPopupButton title={"Login to change default truncation settings"}>
        <SettingsButton label={
          <span className={classes.settingsLabel}>
            Change truncation settings
          </span>
        }/>
      </LoginPopupButton>
}
