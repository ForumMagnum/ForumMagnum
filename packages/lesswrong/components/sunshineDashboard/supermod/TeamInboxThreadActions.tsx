import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import ModerationActionButton from './ModerationActionButton';
import type { InboxAction } from './inboxReducer';
import { isTeamInboxThreadOpen, type TeamInboxThread } from './teamInboxThreads';
import { useTeamInboxThreadUpdates } from './useTeamInboxThreadUpdates';

const styles = defineStyles('TeamInboxThreadActions', (theme: ThemeType) => ({
  root: {
    marginTop: 8,
  },
  buttonRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
  },
  doneNote: {
    fontSize: 12,
    color: theme.palette.grey[600],
  },
  error: {
    marginTop: 4,
    fontSize: 12,
    color: theme.palette.error.main,
  },
}));

const TeamInboxThreadActions = ({ thread, dispatch }: {
  thread: TeamInboxThread;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const classes = useStyles(styles);
  const { resolveAppeal, setAwaitingModeratorReply, pending, error } = useTeamInboxThreadUpdates(thread, dispatch);
  const appealIsOpen = thread.appeal?.status === 'open';
  const threadIsOpen = isTeamInboxThreadOpen(thread);

  const runUnlessPending = (action: () => Promise<void>) => {
    if (!pending) void action();
  };

  return (
    <div className={classes.root}>
      <div className={classes.buttonRow}>
        {/* Approve & Publish is never first: the first slot is where Mark Done sits on other threads, and a misplaced click there must not publish anything */}
        {appealIsOpen && <>
          <ModerationActionButton
            label="Dismiss"
            tooltip="Dismissing will NOT notify the user"
            onClick={() => runUnlessPending(() => resolveAppeal('denied'))}
          />
          <ModerationActionButton
            label="Approve & Publish"
            tooltip="Approving/publishing will send an automated message."
            onClick={() => runUnlessPending(() => resolveAppeal('approved'))}
          />
        </>}
        {threadIsOpen && !appealIsOpen && <ModerationActionButton
          label="Mark Done"
          tooltip="Mark this conversation as handled and move on to the next one."
          onClick={() => runUnlessPending(() => setAwaitingModeratorReply(false, true))}
        />}
        {!threadIsOpen && <>
          <ModerationActionButton
            label="Reopen"
            tooltip="Put this conversation back in the open inbox."
            onClick={() => runUnlessPending(() => setAwaitingModeratorReply(true, false))}
          />
          <span className={classes.doneNote}>Done</span>
        </>}
      </div>
      {error && <div className={classes.error} role="alert">{error}</div>}
    </div>
  );
};

export default TeamInboxThreadActions;
