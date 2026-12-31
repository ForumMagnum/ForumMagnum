import React from 'react';
import ModerationActionButton from './ModerationActionButton';
import type { InboxAction } from './inboxReducer';
import { isTeamInboxThreadOpen, type TeamInboxThread } from './teamInboxThreads';
import { useTeamInboxThreadUpdates } from './useTeamInboxThreadUpdates';

const TeamInboxThreadActions = ({ thread, dispatch }: {
  thread: TeamInboxThread;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const { resolveAppeal, setAwaitingModeratorReply, pending, error } = useTeamInboxThreadUpdates(thread, dispatch);
  const appealIsOpen = thread.appeal?.status === 'open';
  const threadIsOpen = isTeamInboxThreadOpen(thread);

  const runUnlessPending = (action: () => Promise<void>) => {
    if (!pending) void action();
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-1">
        {appealIsOpen && <>
          <ModerationActionButton
            label="Approve & Publish"
            tooltip="Approving/publishing will send an automated message."
            onClick={() => runUnlessPending(() => resolveAppeal('approved'))}
          />
          <ModerationActionButton
            label="Dismiss"
            tooltip="Dismissing will NOT notify the user"
            onClick={() => runUnlessPending(() => resolveAppeal('denied'))}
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
          <span className="text-[12px] text-grey-600">Done</span>
        </>}
      </div>
      {error && <div className="mt-1 text-[12px] text-error-main" role="alert">{error}</div>}
    </div>
  );
};

export default TeamInboxThreadActions;
