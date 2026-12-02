import React, { useEffect, useMemo, useRef } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import FormatDate from '@/components/common/FormatDate';
import UsersName from '@/components/users/UsersName';
import ModerationContentList from './ModerationContentList';
import ModerationContentDetail from './ModerationContentDetail';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import ModerationUndoHistory from './ModerationUndoHistory';
import ModerationUserInfoColumn from './ModerationUserInfoColumn';
import { prettyScrollbars } from '@/themes/styleUtils';
import { getModerationContentItems } from './helpers';
import ReviewTriggerBadge from './ReviewTriggerBadge';
import { getDisplayedReasonForGroupAssignment } from './groupings';

const styles = defineStyles('ModerationUserDetailView', (theme: ThemeType) => ({
  root: {
    backgroundColor: theme.palette.background.paper,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    [theme.breakpoints.down('sm')]: {
      overflowY: 'auto',
    },
  },
  contentSection: {
    display: 'grid',
    gridTemplateColumns: '300px 1fr 1fr 400px',
    [theme.breakpoints.down('sm')]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
    },
  },
  mobileUserHeader: {
    display: 'none',
    [theme.breakpoints.down('sm')]: {
      ...theme.typography.commentStyle,
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
      padding: '10px 12px',
      fontSize: 13,
      color: theme.palette.grey[600],
      backgroundColor: theme.palette.grey[50],
      borderBottom: theme.palette.border.normal,
    },
  },
  mobileUserName: {
    fontSize: 16,
    fontWeight: 600,
    color: theme.palette.grey[900],
  },
  userColumn: {
    borderRight: theme.palette.border.normal,
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 64px)',
    [theme.breakpoints.down('sm')]: {
      order: 1,
      height: 'auto',
      borderRight: 'none',
      borderBottom: theme.palette.border.normal,
    },
  },
  contentListColumn: {
    minWidth: 0,
    borderRight: theme.palette.border.normal,
    height: 'calc(100vh - 64px)',
    ...prettyScrollbars(theme),
    [theme.breakpoints.down('sm')]: {
      height: 'auto',
      borderRight: 'none',
      borderBottom: theme.palette.border.normal,
    },
  },
  // Sits flush against the bottom of the column, taking only the height its
  // contents need, so the rest goes to the user info above it.
  undoQueueColumn: {
    marginTop: 'auto',
    flexShrink: 0,
    [theme.breakpoints.down('sm')]: {
      display: 'none',
    },
  }
}));

const ModerationUserDetailView = ({
  user,
  posts,
  comments,
  focusedContentIndex,
  runningLlmCheckId,
  undoQueue,
  currentUser,
  dispatch,
  onRejectContent,
  appealStatusByContentId,
  sidebar,
  footer,
}: {
  user: SunshineUsersList;
  posts: SunshinePostsList[];
  comments: SunshineCommentsList[];
  focusedContentIndex: number;
  runningLlmCheckId: string | null;
  undoQueue: UndoHistoryItem[];
  currentUser: UsersCurrent;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  /** Starts rejecting an item in the sidebar. Without it, rejecting opens a dialog. */
  onRejectContent?: (contentIndex: number) => void;
  appealStatusByContentId?: ReadonlyMap<string, RejectionAppealStatus>;
  /** The right-hand column */
  sidebar: React.ReactNode;
  /** Shown below the columns */
  footer?: React.ReactNode;
}) => {
  const classes = useStyles(styles);
  const likelyReviewTrigger = getDisplayedReasonForGroupAssignment(user);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current?.scrollTo({ top: 0 });
  }, [user._id]);

  const allContent = useMemo(
    () => getModerationContentItems(user, posts, comments),
    [user, posts, comments],
  );

  return (
    <div className={classes.root} ref={rootRef}>
      <div className={classes.mobileUserHeader}>
        <span className={classes.mobileUserName}><UsersName user={user} /></span>
        {likelyReviewTrigger && <ReviewTriggerBadge badge={likelyReviewTrigger} />}
        <span>{user.karma} karma</span>
        <FormatDate date={user.createdAt} />
      </div>
      <div className={classes.contentSection}>
        <div className={classes.userColumn}>
          <ModerationUserInfoColumn
            user={user}
            posts={posts}
            comments={comments}
            currentUser={currentUser}
            dispatch={dispatch}
          />
          <div className={classes.undoQueueColumn}>
            <ModerationUndoHistory
              undoQueue={undoQueue}
              dispatch={dispatch}
            />
          </div>
        </div>
        <div className={classes.contentListColumn}>
          <ModerationContentList
            items={allContent}
            title="Content"
            focusedItemId={allContent[focusedContentIndex]?._id ?? null}
            runningLlmCheckId={runningLlmCheckId}
            onRejectItem={onRejectContent}
            appealStatusByContentId={appealStatusByContentId}
            dispatch={dispatch}
          />
        </div>
        <div className={classes.contentListColumn}>
          <ModerationContentDetail item={allContent[focusedContentIndex] ?? null} />
        </div>
        {sidebar}
      </div>
      {footer}
    </div>
  );
};

export default ModerationUserDetailView;
