import React, { useCallback, useRef } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import SunshineUserMessages from '../SunshineUserMessages';
import SupermodModeratorActions from './SupermodModeratorActions';
import TeamInboxThreadView from './TeamInboxThreadView';
import { useBalancedSidebarSectionHeights } from './useBalancedSidebarSectionHeights';
import { FILLS_SPACE_SELECTOR, SECTION_SELECTOR, SHARES_SPACE_SELECTOR } from './ModerationSidebarSection';
import type { InboxAction } from './inboxReducer';
import type { ContentItem } from './helpers';
import type { SelectedSidebarTab } from './sidebarTabs';
import type { TeamInboxThread } from './teamInboxThreads';

const styles = defineStyles('ModerationSidebar', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
    // Without another section filling the column, space-sharing sections divide
    // the free height evenly.
    [`&:not(:has(${FILLS_SPACE_SELECTOR})) ${SHARES_SPACE_SELECTOR}`]: {
      flex: '1 1 0',
    },
  },
  userMessagesSections: {
    display: 'contents',
  },
  // Sections the moderator expands also fill space, so they stay visible
  inboxOnly: {
    [`& $userMessagesSections ${SECTION_SELECTOR}:not(${FILLS_SPACE_SELECTOR})`]: {
      display: 'none',
    },
  },
  empty: {
    color: theme.palette.grey[600],
    fontSize: 14,
    textAlign: 'center',
    marginTop: 40,
  },
}));

const ModerationSidebar = ({
  user,
  currentUser,
  posts,
  comments,
  focusedContent,
  inboxThreads,
  inboxOnly,
  sidebarTab,
  setSidebarTab,
  addToUndoQueue,
  dispatch,
  onContentRejectStart,
}: {
  user: SunshineUsersList;
  currentUser: UsersCurrent;
  posts: SunshinePostsList[];
  comments: SunshineCommentsList[];
  focusedContent: ContentItem | null;
  inboxThreads: TeamInboxThread[];
  inboxOnly: boolean;
  sidebarTab: SelectedSidebarTab;
  setSidebarTab: (tab: SelectedSidebarTab) => void;
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  onContentRejectStart: (content: ContentItem) => void;
}) => {
  const classes = useStyles(styles);
  const rootRef = useRef<HTMLDivElement>(null);
  useBalancedSidebarSectionHeights(rootRef);
  const moderatorActionsExpanded = sidebarTab === 'moderatorActions';
  // Moderator Actions collapses to a bare header from the Inbox tab, or while one of these is expanded
  const otherActionSectionExpanded = sidebarTab === 'reject' || sidebarTab === 'dm';
  const showCollapsedModeratorActions = !inboxOnly && !otherActionSectionExpanded;

  const handleRejectStart = useCallback((content: ContentItem) => {
    dispatch({ type: 'ADJUST_USER_REJECTED_CONTENT_COUNT', userId: user._id, delta: 1 });
    onContentRejectStart(content);
  }, [dispatch, user._id, onContentRejectStart]);

  const handleRejectFailed = useCallback(() => {
    dispatch({ type: 'ADJUST_USER_REJECTED_CONTENT_COUNT', userId: user._id, delta: -1 });
  }, [dispatch, user._id]);

  if (!user) {
    return (
      <div className={classes.root} ref={rootRef}>
        <div className={classes.empty}>
          Select a user to review
        </div>
      </div>
    );
  }

  return (
    <div className={classNames(classes.root, { [classes.inboxOnly]: inboxOnly })} ref={rootRef}>
      {inboxThreads.length > 0 && (
        <TeamInboxThreadView key={user._id} threads={inboxThreads} currentUser={currentUser} dispatch={dispatch} />
      )}
      {/* TODO: maybe "expand" should actually open a model with the contents, since expanding a conversation inline is kind of annoying with the "no overflow" thing */}
      <div className={classes.userMessagesSections}>
        <SunshineUserMessages
          key={user._id}
          user={user}
          currentUser={currentUser}
          posts={posts}
          comments={comments}
          focusedContent={focusedContent}
          sidebarTab={sidebarTab}
          setSidebarTab={setSidebarTab}
          onRejectStart={handleRejectStart}
          onRejectFailed={handleRejectFailed}
        />
      </div>
      <SupermodModeratorActions
        user={user}
        currentUser={currentUser}
        expanded={moderatorActionsExpanded}
        showCollapsedActions={showCollapsedModeratorActions}
        onToggle={() => setSidebarTab(moderatorActionsExpanded ? null : 'moderatorActions')}
        addToUndoQueue={addToUndoQueue}
        dispatch={dispatch}
      />
    </div>
  );
};

export default ModerationSidebar;
