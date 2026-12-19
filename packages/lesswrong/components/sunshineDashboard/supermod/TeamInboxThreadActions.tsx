import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useGlobalKeydown } from '@/components/common/withGlobalKeydown';
import { useDialog } from '@/components/common/withDialog';
import ModerationActionButton from './ModerationActionButton';
import { isInTextInput } from './helpers';
import type { InboxAction } from './inboxReducer';
import { isTeamInboxThreadOpen, type TeamInboxThread } from './teamInboxThreads';
import { useTeamInboxThreadUpdates } from './useTeamInboxThreadUpdates';

const MARK_DONE_KEYSTROKE = 'E';
const DISMISS_KEYSTROKE = 'Shift+E';

const styles = defineStyles('TeamInboxThreadActions', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    minWidth: 0,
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
  const { isDialogOpen } = useDialog();
  const { resolveAppeal, setAwaitingModeratorReply, pending, error } = useTeamInboxThreadUpdates(thread, dispatch);
  const appealIsOpen = thread.appeal?.status === 'open';
  const threadIsOpen = isTeamInboxThreadOpen(thread);
  const canMarkDone = threadIsOpen && !appealIsOpen;

  const runUnlessPending = (action: () => Promise<void>) => {
    if (!pending) void action();
  };
  const dismissAppeal = () => runUnlessPending(() => resolveAppeal('denied'));
  const markDone = () => runUnlessPending(() => setAwaitingModeratorReply(false, true));

  // Each key only does anything on the kind of thread that shows its button, so neither can
  // stand in for the other. A held key is ignored: the next thread takes this one's place as
  // soon as it is handled, and a repeat would handle that one too.
  useGlobalKeydown((event: KeyboardEvent) => {
    if (isDialogOpen || event.repeat) return;
    if (event.key.toLowerCase() !== 'e' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (isInTextInput(event.target)) return;
    if (event.shiftKey ? !appealIsOpen : !canMarkDone) return;
    event.preventDefault();
    if (event.shiftKey) {
      dismissAppeal();
    } else {
      markDone();
    }
  });

  return (
    <div className={classes.root}>
      <div className={classes.buttonRow}>
        {/* Approve & Publish is never first: the first slot is where Mark Done sits on other threads, and a misplaced click there must not publish anything */}
        {appealIsOpen && <>
          <ModerationActionButton
            label="Dismiss"
            keystroke={DISMISS_KEYSTROKE}
            tooltip="Dismissing will NOT notify the user"
            onClick={dismissAppeal}
          />
          <ModerationActionButton
            label="Approve & Publish"
            tooltip="Approving/publishing will send an automated message."
            onClick={() => runUnlessPending(() => resolveAppeal('approved'))}
          />
        </>}
        {canMarkDone && <ModerationActionButton
          label="Mark Done"
          keystroke={MARK_DONE_KEYSTROKE}
          tooltip="Mark this conversation as handled and move on to the next one."
          onClick={markDone}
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
