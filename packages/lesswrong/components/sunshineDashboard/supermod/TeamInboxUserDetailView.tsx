import React, { useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import ModerationUserDetailView from './ModerationUserDetailView';
import TeamInboxThreadView from './TeamInboxThreadView';
import SupermodModeratorActions from './SupermodModeratorActions';
import { getModerationContentItems } from './helpers';
import { getAppealedContentId, getAppealStatusByContentId, type TeamInboxUser } from './teamInboxThreads';

const styles = defineStyles('TeamInboxUserDetailView', (theme: ThemeType) => ({
  column: {
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 64px)',
    overflow: 'hidden',
    backgroundColor: theme.palette.background.paper,
    [breakpoints.down('sm')]: {
      order: -1,
      height: '75vh',
      borderBottom: theme.palette.border.normal,
    },
  },
  moderatorActions: {
    flex: '0 0 auto',
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    borderTop: theme.palette.border.normal,
  },
  moderatorActionsExpanded: {
    flex: '1 1 0',
  },
}));

/** A user's details, with their conversations with moderators in place of the moderation sidebar */
const TeamInboxUserDetailView = ({
  inboxUser,
  posts,
  comments,
  contentLoading,
  focusedContentIndex,
  runningLlmCheckId,
  undoQueue,
  addToUndoQueue,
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
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  currentUser: UsersCurrent;
}) => {
  const classes = useStyles(styles);
  const { user, threads } = inboxUser;
  const [moderatorActionsExpanded, setModeratorActionsExpanded] = useState(false);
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
      sidebar={<div className={classes.column}>
        <TeamInboxThreadView
          threads={threads}
          selectedThread={selectedThread}
          onSelectThread={setChosenConversationId}
          currentUser={currentUser}
          dispatch={dispatch}
        />
        <div className={classNames(classes.moderatorActions, { [classes.moderatorActionsExpanded]: moderatorActionsExpanded })}>
          <SupermodModeratorActions
            user={user}
            currentUser={currentUser}
            expanded={moderatorActionsExpanded}
            showCollapsedActions
            onToggle={() => setModeratorActionsExpanded(!moderatorActionsExpanded)}
            addToUndoQueue={addToUndoQueue}
            dispatch={dispatch}
          />
        </div>
      </div>}
    />
  );
};

export default TeamInboxUserDetailView;
