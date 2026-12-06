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
import { breakpoints } from '@/lib/breakpoints';
import ModerationPanelDivider, { getPanelWidthStyle, usePersistedPanelWidth } from './ModerationPanelDivider';

const styles = defineStyles('ModerationUserDetailView', (theme: ThemeType) => ({
  root: {
    backgroundColor: theme.palette.background.paper,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    [breakpoints.down('sm')]: {
      overflowY: 'auto',
    },
  },
  contentSection: {
    display: 'grid',
    gridTemplateColumns: 'var(--supermod-user-column-width, 300px) 0 var(--supermod-content-list-column-width, minmax(0, 1fr)) 0 minmax(0, 1fr) 0 var(--supermod-sidebar-column-width, 400px)',
    [breakpoints.down('sm')]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
    },
  },
  mobileUserHeader: {
    display: 'none',
    [breakpoints.down('sm')]: {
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
    [breakpoints.down('sm')]: {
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
    [breakpoints.down('sm')]: {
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
    [breakpoints.down('sm')]: {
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
  sidebarPanelName,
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
  /** The right-hand column's width is saved under this name */
  sidebarPanelName: string;
  /** Shown below the columns */
  footer?: React.ReactNode;
}) => {
  const classes = useStyles(styles);
  const likelyReviewTrigger = getDisplayedReasonForGroupAssignment(user);
  const rootRef = useRef<HTMLDivElement>(null);
  const userColumnWidth = usePersistedPanelWidth('userColumn');
  const contentListColumnWidth = usePersistedPanelWidth('contentListColumn');
  const sidebarColumnWidth = usePersistedPanelWidth(sidebarPanelName);
  const columnWidthStyle = {
    ...getPanelWidthStyle('--supermod-user-column-width', userColumnWidth.width),
    ...getPanelWidthStyle('--supermod-content-list-column-width', contentListColumnWidth.width),
    ...getPanelWidthStyle('--supermod-sidebar-column-width', sidebarColumnWidth.width),
  };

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
      <div className={classes.contentSection} style={columnWidthStyle}>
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
        <ModerationPanelDivider panelWidth={userColumnWidth} resizes="previous" />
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
        <ModerationPanelDivider panelWidth={contentListColumnWidth} resizes="previous" />
        <div className={classes.contentListColumn}>
          <ModerationContentDetail item={allContent[focusedContentIndex] ?? null} />
        </div>
        <ModerationPanelDivider panelWidth={sidebarColumnWidth} resizes="next" />
        {sidebar}
      </div>
      {footer}
    </div>
  );
};

export default ModerationUserDetailView;
