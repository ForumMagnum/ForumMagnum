import React, { useCallback, useRef, useState } from 'react';
import SunshineUserMessages from '../SunshineUserMessages';
import SupermodModeratorActions from './SupermodModeratorActions';
import TeamInboxThreadView from './TeamInboxThreadView';
import { useBalancedSidebarSectionHeights } from './useBalancedSidebarSectionHeights';
import type { InboxAction } from './inboxReducer';
import type { ContentItem } from './helpers';
import type { SelectedSidebarTab } from './sidebarTabs';
import type { TeamInboxThread } from './teamInboxThreads';

// Without another section filling the column, space-sharing sections divide
// the free height evenly.
const ROOT_CLASSES = "flex h-full flex-col overflow-hidden not-[:has([data-moderation-sidebar-fills-space='true'])]:[&_[data-moderation-sidebar-shares-space='true']]:flex-[1_1_0]";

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
  const rootRef = useRef<HTMLDivElement>(null);
  useBalancedSidebarSectionHeights(rootRef);
  // Kept by id, because answering a thread re-sorts the user's threads
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const selectedInboxThread = inboxThreads.find(({ conversation }) => conversation._id === selectedConversationId) ?? inboxThreads.at(0);
  const moderatorActionsExpanded = sidebarTab === 'moderatorActions';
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
      <div className={ROOT_CLASSES} ref={rootRef}>
        <div className="mt-10 text-center text-[14px] text-grey-600">
          Select a user to review
        </div>
      </div>
    );
  }

  return (
    <div className={ROOT_CLASSES} ref={rootRef}>
      {/* TODO: maybe "expand" should actually open a model with the contents, since expanding a conversation inline is kind of annoying with the "no overflow" thing */}
      {/* Sibling keys must differ: with duplicates, React leaves the previous user's section behind, unresponsive */}
      <SunshineUserMessages
        key={`messages-${user._id}`}
        user={user}
        currentUser={currentUser}
        posts={posts}
        comments={comments}
        focusedContent={focusedContent}
        sidebarTab={sidebarTab}
        setSidebarTab={setSidebarTab}
        onRejectStart={handleRejectStart}
        onRejectFailed={handleRejectFailed}
        inboxViewConversationId={inboxOnly ? selectedInboxThread?.conversation._id : undefined}
      />
      {selectedInboxThread && (
        <TeamInboxThreadView
          key={`inbox-${user._id}`}
          threads={inboxThreads}
          thread={selectedInboxThread}
          onSelectThread={setSelectedConversationId}
          currentUser={currentUser}
          dispatch={dispatch}
        />
      )}
      <SupermodModeratorActions
        user={user}
        currentUser={currentUser}
        expanded={moderatorActionsExpanded}
        showCollapsedActions={showCollapsedModeratorActions}
        inboxThread={selectedInboxThread}
        onToggle={() => setSidebarTab(moderatorActionsExpanded ? null : 'moderatorActions')}
        addToUndoQueue={addToUndoQueue}
        dispatch={dispatch}
      />
    </div>
  );
};

export default ModerationSidebar;
