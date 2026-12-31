import React from 'react';
import classNames from 'classnames';
import { useModerationUserActions } from './useModerationUserActions';
import { TimeRemaining } from './ModerationUndoHistory';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';

const BUTTON_CLASSES = "flex-1 cursor-pointer rounded-[4px] border px-1 py-2.5 text-center text-[14px] font-medium";
const SECONDARY_BUTTON_CLASSES = classNames(BUTTON_CLASSES, "border-grey-alpha/20 bg-paper");

const ModerationMobileUserActionBar = ({ user, currentUser, undoQueue, addToUndoQueue, dispatch, onOpenMore }: {
  user: SunshineUsersList;
  currentUser: UsersCurrent;
  undoQueue: UndoHistoryItem[];
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
  onOpenMore: () => void;
}) => {
  const { handleReview, handleSnoozeChoice, handleRejectContentAndRemove } = useModerationUserActions({ selectedUser: user, currentUser, addToUndoQueue, dispatch });
  const latestUndoItem = undoQueue.at(-1);

  return (
    <div className="sticky bottom-0 z-2 mt-auto border-t border-grey-alpha/20 bg-paper shadow-[0_-2px_6px_--alpha(var(--lw-color-grey-alpha)/8%)]">
      {latestUndoItem && (
        <div className="flex items-center gap-2 border-b border-grey-alpha/10 bg-grey-100 px-3 py-2 text-[13px]">
          <span className="min-w-0 flex-1 truncate">
            <span className="mr-1.5 font-semibold">{latestUndoItem.user.displayName}</span>
            {latestUndoItem.actionLabel}
          </span>
          <TimeRemaining expiresAt={latestUndoItem.expiresAt} />
          <span className="cursor-pointer px-2 py-1 font-semibold text-primary-main" onClick={() => dispatch({ type: 'UNDO_ACTION', userId: latestUndoItem.user._id })}>
            Undo
          </span>
        </div>
      )}
      <div className="flex gap-2 px-3 py-2">
        <div className={classNames(BUTTON_CLASSES, "border-primary-main bg-primary-main text-always-white")} onClick={handleReview}>Approve</div>
        <div className={classNames(SECONDARY_BUTTON_CLASSES, "text-grey-900")} onClick={handleSnoozeChoice}>Snooze</div>
        <div className={classNames(SECONDARY_BUTTON_CLASSES, "text-error-main")} onClick={handleRejectContentAndRemove}>Reject</div>
        <div className={classNames(SECONDARY_BUTTON_CLASSES, "text-grey-900")} onClick={onOpenMore}>More</div>
      </div>
    </div>
  );
};

export default ModerationMobileUserActionBar;
