import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import ModerationUserDetailView from './ModerationUserDetailView';
import TeamInboxThreadView from './TeamInboxThreadView';
import { getModerationContentItems } from './helpers';
import { addUserConversationsToThreads, getAppealedContentId, getAppealStatusByContentId, type TeamInboxUser } from './teamInboxThreads';

const TeamInboxUserConversationsQuery = gql(`
  query teamInboxUserConversationsQuery($userId: String) {
    conversations(selector: { moderatorConversations: { userId: $userId, showArchive: true } }, limit: 50) {
      results {
        ...DoneTeamInboxConversation
      }
    }
  }
`);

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
  const { user } = inboxUser;
  const { data } = useQuery(TeamInboxUserConversationsQuery, {
    variables: { userId: user._id },
    fetchPolicy: 'cache-and-network',
  });
  const userConversations = data?.conversations?.results;
  const threads = useMemo(
    () => addUserConversationsToThreads(inboxUser.threads, userConversations ?? []),
    [inboxUser.threads, userConversations],
  );
  // Chosen once, because answering a thread moves it behind the user's other open threads
  const [chosenConversationId, setChosenConversationId] = useState(() => threads[0].conversation._id);
  const selectedThread = threads.find(thread => thread.conversation._id === chosenConversationId) ?? threads[0];

  const appealStatusByContentId = useMemo(() => getAppealStatusByContentId(threads), [threads]);

  const selectedConversationId = selectedThread.conversation._id;
  const appealedContentId = selectedThread.appeal && getAppealedContentId(selectedThread.appeal);
  const autoSelectedConversationIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (contentLoading || autoSelectedConversationIdRef.current === selectedConversationId) return;
    autoSelectedConversationIdRef.current = selectedConversationId;
    const appealedContentIndex = getModerationContentItems(user, posts, comments).findIndex(item => item._id === appealedContentId);
    if (appealedContentIndex !== -1) {
      dispatch({ type: 'OPEN_CONTENT', contentIndex: appealedContentIndex });
    }
  }, [contentLoading, user, posts, comments, appealedContentId, selectedConversationId, dispatch]);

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
