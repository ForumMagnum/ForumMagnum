'use client';

import React, { useEffect, useState } from 'react';
import classNames from 'classnames';
import type { UndoHistoryItem, InboxAction } from './inboxReducer';
import KeystrokeDisplay from './KeystrokeDisplay';
import { UNDO_QUEUE_DURATION } from './constants';
import { useCurrentTime } from '@/lib/utils/timeUtil';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import { SECTION_TITLE_CLASSES } from './supermodClasses';

const ProgressBar = ({ expiresAt, totalDuration }: { expiresAt: number; totalDuration: number }) => {
  const now = useCurrentTime();
  const [timeRemaining, setTimeRemaining] = useState(Math.max(0, expiresAt - now.getTime()));

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(0, expiresAt - Date.now());
      setTimeRemaining(remaining);
    }, 100);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const percentRemaining = Math.max(0, Math.min(100, (timeRemaining / totalDuration) * 100));

  return (
    <div className="relative h-0.5 bg-grey-200">
      <div className="h-full bg-primary-main transition-[width] duration-100 ease-linear" style={{ width: `${percentRemaining}%` }} />
    </div>
  );
};

export const TimeRemaining = ({ expiresAt }: { expiresAt: number }) => {
  const now = useCurrentTime();
  const [timeRemaining, setTimeRemaining] = useState(Math.max(0, expiresAt - now.getTime()));

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(0, expiresAt - Date.now());
      setTimeRemaining(remaining);
    }, 100);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const secondsRemaining = Math.ceil(timeRemaining / 1000);

  return <span className="min-w-5 text-[11px] text-grey-500">{secondsRemaining}s</span>;
};

const ModerationUndoHistory = ({
  undoQueue,
  dispatch,
}: {
  undoQueue: UndoHistoryItem[];
  dispatch: React.Dispatch<InboxAction>;
}) => {
  // Warn user if they try to close the tab or navigate away while there are pending actions
  useEffect(() => {
    if (undoQueue.length === 0) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Legacy browsers may still be relying on returnValue to be set
      // https://developer.mozilla.org/en-US/docs/Web/API/BeforeUnloadEvent/returnValue
      event.returnValue = 'Pending undo queue entries!';
      return 'Pending undo queue entries!';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [undoQueue.length]);

  const handleUndo = (userId: string) => {
    dispatch({ type: 'UNDO_ACTION', userId });
  };

  const handleMarkAllDone = () => {
    for (const item of undoQueue) {
      // Cancel the pending expiration timeout so the action doesn't run twice
      clearTimeout(item.timeoutId);
      dispatch({ type: 'EXPIRE_UNDO_ITEM', userId: item.user._id });
      void item.executeAction();
    }
  };

  return (
    <div className="flex flex-col overflow-auto border-t border-grey-alpha/20 p-5">
      <div className="mb-4 last:mb-0">
        <div className="flex items-baseline justify-between gap-2">
          <div className={classNames("mb-2", SECTION_TITLE_CLASSES)}>Undo Queue</div>
          {undoQueue.length > 0 && (
            <div className="cursor-pointer text-[11px] font-normal whitespace-nowrap text-grey-500 hover:text-grey-800" onClick={handleMarkAllDone}>
              Mark all done
            </div>
          )}
        </div>
        {undoQueue.length === 0 ? (
          <div className="text-[12px] text-grey-500 italic">No pending actions</div>
        ) : (
          [...undoQueue].reverse().map((item, index) => (
            <div 
              key={item.user._id} 
              className="mb-2 cursor-pointer overflow-hidden rounded-[4px] border border-grey-alpha/10 bg-page-active-area-background text-[13px] transition-[background-color] duration-100 last:mb-0 hover:bg-grey-100"
              onClick={() => handleUndo(item.user._id)}
            >
              <ProgressBar expiresAt={item.expiresAt} totalDuration={UNDO_QUEUE_DURATION} />
              <div className="flex items-center justify-between gap-2 p-2">
                <div className="flex flex-1 items-center gap-2">
                  <span className="w-[100px] shrink-0 truncate font-semibold">{item.user.displayName}</span>
                  <span className="text-[12px] text-grey-600">{item.actionLabel}</span>
                  <ConcurrentModeratorChangeIndicator documentId={item.user._id} variant="badge" />
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <TimeRemaining expiresAt={item.expiresAt} />
                  {index === 0 && <KeystrokeDisplay keystroke="Ctrl+Z" />}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ModerationUndoHistory;

