import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import ModerationUserDetailView from './ModerationUserDetailView';
import TeamInboxThreadView from './TeamInboxThreadView';
import { getModerationContentItems } from './helpers';
import { getAppealedContentId, getAppealStatusByContentId, type TeamInboxUser } from './teamInboxThreads';

/** A user's details, with their conversations with moderators in place of the moderation sidebar */
const TeamInboxUserDetailView = ({
  inboxUser,
  posts,
  comments,
  contentLoading,
  focusedContentIndex,
  runningLlmCheckId,
  undoQueue,
  dispatch,
  currentUser,
}: {
  inboxUser: TeamInboxUser;
  posts: SunshinePostsList[];
  comments: SunshineCommentsList[];
  contentLoading: boolean;
  focusedContentIndex: number;
  runningLlmCheckId: string | null;
  undoQueue: UndoHistoryItem[];
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  currentUser: UsersCurrent;
}) => {
  const { user, threads } = inboxUser;
  const [chosenConversationId, setChosenConversationId] = useState<string | null>(null);
  const selectedThread = threads.find(thread => thread.conversation._id === chosenConversationId) ?? threads[0];

  const appealStatusByContentId = useMemo(() => getAppealStatusByContentId(threads), [threads]);
  const allContent = useMemo(
    () => getModerationContentItems(user, posts, comments),
    [user, posts, comments],
  );

  const selectedConversationId = selectedThread.conversation._id;
  const appealedContentId = selectedThread.appeal && getAppealedContentId(selectedThread.appeal);
  const autoSelectedConversationIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (contentLoading || autoSelectedConversationIdRef.current === selectedConversationId) return;
    autoSelectedConversationIdRef.current = selectedConversationId;
    const appealedContentIndex = allContent.findIndex(item => item._id === appealedContentId);
    if (appealedContentIndex !== -1) {
      dispatch({ type: 'OPEN_CONTENT', contentIndex: appealedContentIndex });
    }
  }, [contentLoading, allContent, appealedContentId, selectedConversationId, dispatch]);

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
      appealStatusByContentId={appealStatusByContentId}
      sidebar={<TeamInboxThreadView
        threads={threads}
        selectedThread={selectedThread}
        onSelectThread={setChosenConversationId}
        currentUser={currentUser}
        dispatch={dispatch}
      />}
    />
  );
};

export default TeamInboxUserDetailView;
