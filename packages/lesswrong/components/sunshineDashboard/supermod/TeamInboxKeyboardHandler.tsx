import { useMemo } from 'react';
import type { CommandPaletteItem } from '@/components/common/CommandPalette';
import { useSupermodKeyboardCommands } from '@/components/hooks/useSupermodKeyboardCommands';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import { useModerationUserCommands } from './useModerationUserCommands';

const TeamInboxKeyboardHandler = ({
  focusedUserId,
  openedUser,
  focusedContentIndex,
  currentUser,
  addToUndoQueue,
  undoQueue,
  onNextTab,
  onPrevTab,
  dispatch,
}: {
  focusedUserId: string | null;
  /** The user shown in the detail view, if it's open */
  openedUser: SunshineUsersList | null;
  focusedContentIndex: number;
  currentUser: UsersCurrent;
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  undoQueue: UndoHistoryItem[];
  onNextTab: () => void;
  onPrevTab: () => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) => {
  const isDetailView = !!openedUser;
  const { allContent, commands: userCommands } = useModerationUserCommands({
    selectedUser: openedUser,
    selectedContentIndex: focusedContentIndex,
    isDetailView,
    currentUser,
    addToUndoQueue,
    undoQueue,
    dispatch,
  });
  const contentLength = allContent.length;

  const nextContentOrUserCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Next Content Item' : 'Next User',
    keystroke: 'ArrowDown',
    isDisabled: () => isDetailView && contentLength === 0,
    execute: () => dispatch(isDetailView ? { type: 'NEXT_CONTENT', contentLength } : { type: 'NEXT_INBOX_USER' }),
  }), [isDetailView, contentLength, dispatch]);

  const previousContentOrUserCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Previous Content Item' : 'Previous User',
    keystroke: 'ArrowUp',
    isDisabled: () => isDetailView && contentLength === 0,
    execute: () => dispatch(isDetailView ? { type: 'PREV_CONTENT', contentLength } : { type: 'PREV_INBOX_USER' }),
  }), [isDetailView, contentLength, dispatch]);

  const nextUserOrTabCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Next User' : 'Next Tab',
    keystroke: 'ArrowRight',
    isDisabled: () => false,
    execute: isDetailView ? () => dispatch({ type: 'NEXT_INBOX_USER' }) : onNextTab,
  }), [isDetailView, onNextTab, dispatch]);

  const previousUserOrTabCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Previous User' : 'Previous Tab',
    keystroke: 'ArrowLeft',
    isDisabled: () => false,
    execute: isDetailView ? () => dispatch({ type: 'PREV_INBOX_USER' }) : onPrevTab,
  }), [isDetailView, onPrevTab, dispatch]);

  const openOrCloseDetailViewCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Close Detail View' : 'Open Detail View',
    keystroke: isDetailView ? 'esc' : 'enter',
    isDisabled: () => !isDetailView && !focusedUserId,
    execute: () => {
      if (isDetailView) {
        dispatch({ type: 'CLOSE_INBOX_USER' });
      } else if (focusedUserId) {
        dispatch({ type: 'OPEN_INBOX_USER', userId: focusedUserId });
      }
    },
  }), [isDetailView, focusedUserId, dispatch]);

  const commands: CommandPaletteItem[] = useMemo(() => [
    ...Object.values(userCommands),
    nextContentOrUserCommand,
    previousContentOrUserCommand,
    nextUserOrTabCommand,
    previousUserOrTabCommand,
    openOrCloseDetailViewCommand,
  ], [userCommands, nextContentOrUserCommand, previousContentOrUserCommand, nextUserOrTabCommand, previousUserOrTabCommand, openOrCloseDetailViewCommand]);

  useSupermodKeyboardCommands({
    commands,
    allowWithSpecialKeys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'z'],
  });

  return null;
};

export default TeamInboxKeyboardHandler;
