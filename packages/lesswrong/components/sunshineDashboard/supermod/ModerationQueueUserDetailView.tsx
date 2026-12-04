import React, { useCallback, useMemo, useState } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import ModerationSidebar from './ModerationSidebar';
import ModerationUserDetailView from './ModerationUserDetailView';
import type { SelectedSidebarTab } from './sidebarTabs';
import { getModerationContentItems, getNextUnapprovedContentIndex, isMapPin, type ContentItem } from './helpers';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import ModerationMobileUserActionBar from './ModerationMobileUserActionBar';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('ModerationQueueUserDetailView', (theme: ThemeType) => ({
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
}));

const ModerationQueueUserDetailView = ({
  user,
  posts,
  comments,
  focusedContentIndex,
  runningLlmCheckId,
  sidebarTab,
  undoQueue,
  addToUndoQueue,
  dispatch,
  currentUser,
}: {
  user: SunshineUsersList;
  posts: SunshinePostsList[];
  comments: SunshineCommentsList[];
  focusedContentIndex: number;
  runningLlmCheckId: string | null;
  sidebarTab: SelectedSidebarTab;
  undoQueue: UndoHistoryItem[];
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  currentUser: UsersCurrent;
}) => {
  const classes = useStyles(styles);
  const [mobileSidebarUserId, setMobileSidebarUserId] = useState<string | null>(null);
  const mobileSidebarOpen = mobileSidebarUserId === user._id;

  const setSidebarTab = useCallback(
    (tab: SelectedSidebarTab) => dispatch({ type: 'SET_SIDEBAR_TAB', tab }),
    [dispatch]
  );

  const allContent = useMemo(
    () => getModerationContentItems(user, posts, comments),
    [user, posts, comments],
  );

  const focusedItem = allContent[focusedContentIndex];
  const focusedContent = focusedItem && !isMapPin(focusedItem) ? focusedItem : null;

  const handleRejectContent = useCallback(
    (contentIndex: number) => dispatch({ type: 'OPEN_CONTENT', contentIndex, sidebarTab: 'reject' }),
    [dispatch]
  );

  const handleContentRejectStart = useCallback((content: ContentItem) => {
    const nextContentIndex = getNextUnapprovedContentIndex(allContent, content._id);
    if (nextContentIndex !== null) {
      dispatch({ type: 'OPEN_CONTENT', contentIndex: nextContentIndex });
    }
  }, [allContent, dispatch]);

  return (
    <ModerationUserDetailView
      user={user}
      posts={posts}
      comments={comments}
      focusedContentIndex={focusedContentIndex}
      runningLlmCheckId={runningLlmCheckId}
      undoQueue={undoQueue}
      currentUser={currentUser}
      dispatch={dispatch}
      onRejectContent={handleRejectContent}
      sidebar={<div className={classNames(classes.sidebarColumn, { [classes.mobileSidebarOpen]: mobileSidebarOpen })}>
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
            sidebarTab={sidebarTab}
            setSidebarTab={setSidebarTab}
            addToUndoQueue={addToUndoQueue}
            dispatch={dispatch}
            onContentRejectStart={handleContentRejectStart}
          />
        </div>
      </div>}
      footer={<div className={classes.mobileActionBar}>
        <ModerationMobileUserActionBar
          user={user}
          currentUser={currentUser}
          undoQueue={undoQueue}
          addToUndoQueue={addToUndoQueue}
          dispatch={dispatch}
          onOpenMore={() => setMobileSidebarUserId(user._id)}
        />
      </div>}
    />
  );
};

export default ModerationQueueUserDetailView;
