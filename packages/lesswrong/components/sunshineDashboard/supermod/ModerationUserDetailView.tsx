import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import FormatDate from '@/components/common/FormatDate';
import UsersName from '@/components/users/UsersName';
import ModerationContentList from './ModerationContentList';
import ModerationContentDetail from './ModerationContentDetail';
import type { InboxAction, InboxState } from './inboxReducer';
import ModerationSidebar from './ModerationSidebar';
import ModerationUndoHistory from './ModerationUndoHistory';
import ModerationUserInfoColumn from './ModerationUserInfoColumn';
import { prettyScrollbars } from '@/themes/styleUtils';
import type { SelectedSidebarTab } from './sidebarTabs';
import { getModerationContentItems, getNextUnapprovedContentIndex, isMapPin, type ContentItem } from './helpers';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import ModerationMobileUserActionBar from './ModerationMobileUserActionBar';
import ReviewTriggerBadge from './ReviewTriggerBadge';
import { getDisplayedReasonForGroupAssignment } from './groupings';
import { breakpoints } from '@/lib/breakpoints';
import ModerationPanelDivider, { getPanelWidthStyle, usePersistedPanelOpen, usePersistedPanelWidth } from './ModerationPanelDivider';
import ForumIcon from '@/components/common/ForumIcon';
import { getAppealStatusByContentId, type TeamInboxThread } from './teamInboxThreads';

const COLLAPSED_USER_HEADER_HEIGHT = 36;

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
  // With the user column closed, its track and divider are gone and the
  // one-line user header above the grid takes that height from the columns.
  userPanelClosed: {
    [breakpoints.up('md')]: {
      gridTemplateColumns: 'var(--supermod-content-list-column-width, minmax(0, 1fr)) 0 minmax(0, 1fr) 0 var(--supermod-sidebar-column-width, 400px)',
      '& $userColumn': {
        display: 'none',
      },
      '& $contentListColumn, & $sidebarColumn': {
        height: `calc(100vh - 64px - ${COLLAPSED_USER_HEADER_HEIGHT}px)`,
      },
    },
  },
  // Names the user on small screens, and on wide ones while the user column is closed
  userHeader: {
    ...theme.typography.commentStyle,
    display: 'none',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    padding: '10px 12px',
    fontSize: 13,
    color: theme.palette.grey[600],
    backgroundColor: theme.palette.grey[50],
    borderBottom: theme.palette.border.normal,
    [breakpoints.down('sm')]: {
      display: 'flex',
    },
  },
  userHeaderPanelClosed: {
    [breakpoints.up('md')]: {
      display: 'flex',
      flexWrap: 'nowrap',
      flexShrink: 0,
      boxSizing: 'border-box',
      height: COLLAPSED_USER_HEADER_HEIGHT,
      padding: '0 12px',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
    },
  },
  userHeaderName: {
    fontSize: 16,
    fontWeight: 600,
    color: theme.palette.grey[900],
  },
  userPanelToggle: {
    ...theme.typography.commentStyle,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
    padding: '2px 8px',
    border: theme.palette.border.normal,
    borderRadius: 3,
    background: 'none',
    fontSize: 12,
    color: theme.palette.grey[700],
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: theme.palette.greyAlpha(0.08),
    },
    // Small screens stack every panel, so there is nothing to close
    [breakpoints.down('sm')]: {
      display: 'none',
    },
  },
  userPanelToggleIcon: {
    fontSize: 11,
  },
  userColumnHeader: {
    flexShrink: 0,
    padding: '6px 14px',
    backgroundColor: theme.palette.grey[50],
    borderBottom: theme.palette.border.normal,
    [breakpoints.down('sm')]: {
      display: 'none',
    },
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
  sidebarColumn: {
    height: 'calc(100vh - 64px)',
    display: 'flex',
    flexDirection: 'column',
    [breakpoints.down('sm')]: {
      display: 'none',
    },
  },
  mobileSidebarOpen: {
    [breakpoints.down('sm')]: {
      display: 'flex',
      position: 'fixed',
      top: 'var(--header-height)',
      bottom: 0,
      left: 0,
      right: 0,
      height: 'auto',
      zIndex: 3,
      backgroundColor: theme.palette.background.paper,
    },
  },
  mobileSidebarHeader: {
    display: 'none',
    [breakpoints.down('sm')]: {
      ...theme.typography.commentStyle,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexShrink: 0,
      padding: '10px 12px',
      fontSize: 14,
      fontWeight: 600,
      borderBottom: theme.palette.border.normal,
    },
  },
  mobileSidebarClose: {
    color: theme.palette.primary.main,
    cursor: 'pointer',
  },
  mobileActionBar: {
    display: 'none',
    [breakpoints.down('sm')]: {
      display: 'contents',
    },
  },
  // Takes the column height left below the concurrent-change banner
  sidebarBody: {
    flex: 1,
    minHeight: 0,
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
  contentLoading,
  inboxThreads,
  focusedContentIndex,
  runningLlmCheckId,
  sidebarTab,
  addToUndoQueue,
  dispatch,
  state,
  currentUser,
}: {
  user: SunshineUsersList;
  posts: SunshinePostsList[];
  comments: SunshineCommentsList[];
  contentLoading: boolean;
  inboxThreads: TeamInboxThread[];
  focusedContentIndex: number;
  runningLlmCheckId: string | null;
  sidebarTab: SelectedSidebarTab;
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  state: InboxState;
  currentUser: UsersCurrent;
}) => {
  const classes = useStyles(styles);
  const [mobileSidebarUserId, setMobileSidebarUserId] = useState<string | null>(null);
  const mobileSidebarOpen = mobileSidebarUserId === user._id;
  const likelyReviewTrigger = getDisplayedReasonForGroupAssignment(user);
  const rootRef = useRef<HTMLDivElement>(null);
  const [userPanelOpen, setUserPanelOpen] = usePersistedPanelOpen('userColumn', false);
  const userColumnWidth = usePersistedPanelWidth('userColumn');
  const contentListColumnWidth = usePersistedPanelWidth('contentListColumn');
  const sidebarColumnWidth = usePersistedPanelWidth('sidebarColumn');
  const columnWidthStyle = {
    ...getPanelWidthStyle('--supermod-user-column-width', userColumnWidth.width),
    ...getPanelWidthStyle('--supermod-content-list-column-width', contentListColumnWidth.width),
    ...getPanelWidthStyle('--supermod-sidebar-column-width', sidebarColumnWidth.width),
  };

  useEffect(() => {
    rootRef.current?.scrollTo({ top: 0 });
  }, [user._id]);

  const setSidebarTab = useCallback(
    (tab: SelectedSidebarTab) => dispatch({ type: 'SET_SIDEBAR_TAB', tab }),
    [dispatch]
  );

  const allContent = useMemo(
    () => getModerationContentItems(user, posts, comments),
    [user, posts, comments],
  );

  const appealStatusByContentId = useMemo(() => getAppealStatusByContentId(inboxThreads), [inboxThreads]);

  // Selects the content an open appeal disputes, once per user, after their content has loaded
  const appealSelectedUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (contentLoading || appealSelectedUserIdRef.current === user._id) return;
    appealSelectedUserIdRef.current = user._id;
    const appealedContentIndex = allContent.findIndex(item => appealStatusByContentId.get(item._id) === 'open');
    if (appealedContentIndex !== -1) {
      dispatch({ type: 'OPEN_CONTENT', contentIndex: appealedContentIndex });
    }
  }, [contentLoading, user._id, allContent, appealStatusByContentId, dispatch]);

  const focusedItem = useMemo(() =>
    allContent[focusedContentIndex] || null,
    [allContent, focusedContentIndex]
  );
  const focusedContent = focusedItem && !isMapPin(focusedItem) ? focusedItem : null;

  const handleContentRejectStart = useCallback((content: ContentItem) => {
    const nextContentIndex = getNextUnapprovedContentIndex(allContent, content._id);
    if (nextContentIndex !== null) {
      dispatch({ type: 'OPEN_CONTENT', contentIndex: nextContentIndex });
    }
  }, [allContent, dispatch]);

  return (
    <div className={classes.root} ref={rootRef}>
      <div className={classNames(classes.userHeader, { [classes.userHeaderPanelClosed]: !userPanelOpen })}>
        {!userPanelOpen && <button
          type="button"
          className={classes.userPanelToggle}
          onClick={() => setUserPanelOpen(true)}
          aria-expanded={false}
          title="Show the user's notes, stats and bio"
        >
          <ForumIcon icon="ThickChevronRight" className={classes.userPanelToggleIcon} />
          User details
        </button>}
        <span className={classes.userHeaderName}><UsersName user={user} /></span>
        {likelyReviewTrigger && <ReviewTriggerBadge badge={likelyReviewTrigger} />}
        <span>{user.karma} karma</span>
        <FormatDate date={user.createdAt} />
      </div>
      <div className={classNames(classes.contentSection, { [classes.userPanelClosed]: !userPanelOpen })} style={columnWidthStyle}>
        <div className={classes.userColumn}>
          <div className={classes.userColumnHeader}>
            <button
              type="button"
              className={classes.userPanelToggle}
              onClick={() => setUserPanelOpen(false)}
              aria-expanded={true}
            >
              <ForumIcon icon="ThickChevronLeft" className={classes.userPanelToggleIcon} />
              Hide user details
            </button>
          </div>
          <ModerationUserInfoColumn
            user={user}
            posts={posts}
            comments={comments}
            currentUser={currentUser}
            dispatch={dispatch}
          />
          <div className={classes.undoQueueColumn}>
            <ModerationUndoHistory
              undoQueue={state.undoQueue}
              dispatch={dispatch}
            />
          </div>
        </div>
        {userPanelOpen && <ModerationPanelDivider panelWidth={userColumnWidth} resizes="previous" />}
        <div className={classes.contentListColumn}>
          <ModerationContentList
            items={allContent}
            title="Content"
            focusedItemId={allContent[focusedContentIndex]?._id ?? null}
            runningLlmCheckId={runningLlmCheckId}
            appealStatusByContentId={appealStatusByContentId}
            dispatch={dispatch}
          />
        </div>
        <ModerationPanelDivider panelWidth={contentListColumnWidth} resizes="previous" />
        <div className={classes.contentListColumn}>
          <ModerationContentDetail item={focusedItem} />
        </div>
        <ModerationPanelDivider panelWidth={sidebarColumnWidth} resizes="next" />
        <div className={classNames(classes.sidebarColumn, { [classes.mobileSidebarOpen]: mobileSidebarOpen })}>
          <div className={classes.mobileSidebarHeader}>
            <span>All actions</span>
            <span className={classes.mobileSidebarClose} onClick={() => setMobileSidebarUserId(null)}>Close</span>
          </div>
          <ConcurrentModeratorChangeIndicator documentId={user._id} variant="banner" />
          <div className={classes.sidebarBody}>
            <ModerationSidebar
              user={user}
              currentUser={currentUser}
              posts={posts}
              comments={comments}
              focusedContent={focusedContent}
              inboxThreads={inboxThreads}
              inboxOnly={state.activeTab === 'inbox' && inboxThreads.length > 0}
              sidebarTab={sidebarTab}
              setSidebarTab={setSidebarTab}
              addToUndoQueue={addToUndoQueue}
              dispatch={dispatch}
              onContentRejectStart={handleContentRejectStart}
            />
          </div>
        </div>
      </div>
      <div className={classes.mobileActionBar}>
        <ModerationMobileUserActionBar
          user={user}
          currentUser={currentUser}
          undoQueue={state.undoQueue}
          addToUndoQueue={addToUndoQueue}
          dispatch={dispatch}
          onOpenMore={() => setMobileSidebarUserId(user._id)}
        />
      </div>
    </div>
  );
};

export default ModerationUserDetailView;
