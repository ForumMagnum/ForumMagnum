import React, { useCallback, useMemo } from 'react';
import type { CommandPaletteItem } from '@/components/common/CommandPalette';
import { useSupermodKeyboardCommands } from '@/components/hooks/useSupermodKeyboardCommands';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import { useRejectContent } from '@/components/hooks/useRejectContent';
import { canRejectContent, isPost } from './helpers';
import { useModerationUserCommands } from './useModerationUserCommands';

const ModerationUserKeyboardHandler = ({
  onNextUser,
  onPrevUser,
  onOpenDetail,
  onCloseDetail,
  onNextTab,
  onPrevTab,
  selectedUser,
  selectedContentIndex,
  currentUser,
  addToUndoQueue,
  undoQueue,
  isDetailView,
  onFocusRejectTab,
  dispatch,
}: {
  onNextUser: () => void;
  onPrevUser: () => void;
  onOpenDetail: () => void;
  onCloseDetail: () => void;
  onNextTab: () => void;
  onPrevTab: () => void;
  selectedUser: SunshineUsersList | null;
  selectedContentIndex: number;
  isDetailView: boolean;
  currentUser: UsersCurrent;
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  undoQueue: UndoHistoryItem[];
  /** Moves the moderation sidebar to its "reject the selected content" tab. */
  onFocusRejectTab: () => void;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) => {
  const {
    allContent,
    selectedContent,
    commands: {
      rerunLlmCheckCommand,
      approveCommand,
      approveCurrentOnlyCommand,
      snoozeChoiceCommand,
      removeCommand,
      removeKeepingReviewStatusCommand,
      ban3moCommand,
      purgeCommand,
      flagCommand,
      copyUserIdCommand,
      rejectLatestAndRemoveCommand,
      restrictAndNotifyCommand,
      disablePostingCommand,
      disableCommentingCommand,
      disableMessagingCommand,
      disableVotingCommand,
      toggleAllPermissionsCommand,
      undoMostRecentActionCommand,
    },
  } = useModerationUserCommands({ selectedUser, selectedContentIndex, isDetailView, currentUser, addToUndoQueue, undoQueue, dispatch });

  const {
    unrejectContent,
  } = useRejectContent();

  const handleUnrejectCurrentContent = useCallback(() => {
    if (!selectedUser) return;
    if (!selectedContent?.rejected) return;
    if (!confirm("Are you sure you want to unreject this content?")) return;

    const contentWrapper = isPost(selectedContent) ? {
      collectionName: 'Posts' as const,
      document: selectedContent,
    } : {
      collectionName: 'Comments' as const,
      document: selectedContent,
    };

    dispatch({ type: 'ADJUST_USER_REJECTED_CONTENT_COUNT', userId: selectedUser._id, delta: -1 });
    void unrejectContent(contentWrapper);
  }, [selectedUser, selectedContent, unrejectContent, dispatch]);

  const rejectOrUnrejectCommand: CommandPaletteItem = useMemo(() => ({
    label: selectedContent?.rejected ? 'Unreject' : 'Reject',
    keystroke: 'R',
    isDisabled: () => (
      !isDetailView
      || !selectedUser
      || (selectedContent?.rejected
          ? !selectedContent.rejected
          : !canRejectContent(selectedContent))
    ),
    execute: selectedContent?.rejected
      ? handleUnrejectCurrentContent
      : onFocusRejectTab,
  }), [isDetailView, selectedUser, selectedContent, onFocusRejectTab, handleUnrejectCurrentContent]);

  const messageCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Message',
    keystroke: 'M',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: () => dispatch({ type: 'SET_SIDEBAR_TAB', tab: 'dm' }),
  }), [isDetailView, selectedUser, dispatch]);

  const nextContentOrUserCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Next Content Item' : 'Next User',
    keystroke: 'ArrowDown',
    isDisabled: () => isDetailView
      ? allContent.length === 0
      : false,
    execute: isDetailView
      ? () => dispatch({ type: 'NEXT_CONTENT', contentLength: allContent.length })
      : onNextUser,
  }), [isDetailView, allContent.length, dispatch, onNextUser]);

  const previousContentOrUserCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Previous Content Item' : 'Previous User',
    keystroke: 'ArrowUp',
    isDisabled: () => isDetailView
      ? allContent.length === 0
      : false,
    execute: isDetailView
      ? () => dispatch({ type: 'PREV_CONTENT', contentLength: allContent.length })
      : onPrevUser,
  }), [isDetailView, allContent.length, dispatch, onPrevUser]);

  const nextUserOrTabCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Next User' : 'Next Tab',
    keystroke: 'ArrowRight',
    isDisabled: () => false,
    execute: isDetailView ? onNextUser : onNextTab,
  }), [onNextUser, onNextTab, isDetailView]);
  
  const previousUserOrTabCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Previous User' : 'Previous Tab',
    keystroke: 'ArrowLeft',
    isDisabled: () => false,
    execute: isDetailView ? onPrevUser : onPrevTab,
  }), [onPrevUser, onPrevTab, isDetailView]);

  const openOrCloseDetailViewCommand: CommandPaletteItem = useMemo(() => ({
    label: isDetailView ? 'Close Detail View' : 'Open Detail View',
    keystroke: isDetailView ? 'esc' : 'enter',
    isDisabled: () => !selectedUser,
    execute: isDetailView ? onCloseDetail : onOpenDetail,
  }), [onCloseDetail, onOpenDetail, isDetailView, selectedUser]);

  const commands: CommandPaletteItem[] = useMemo(() => [
    rerunLlmCheckCommand,
    approveCommand, approveCurrentOnlyCommand,
    snoozeChoiceCommand,
    removeCommand, removeKeepingReviewStatusCommand,
    rejectOrUnrejectCommand, messageCommand, rejectLatestAndRemoveCommand, restrictAndNotifyCommand,
    purgeCommand,
    flagCommand,
    copyUserIdCommand,
    disablePostingCommand, disableCommentingCommand, disableMessagingCommand, disableVotingCommand, toggleAllPermissionsCommand,
    nextContentOrUserCommand, previousContentOrUserCommand, nextUserOrTabCommand, previousUserOrTabCommand,
    openOrCloseDetailViewCommand, undoMostRecentActionCommand,
    ban3moCommand,
  ], [rerunLlmCheckCommand, approveCommand, approveCurrentOnlyCommand, snoozeChoiceCommand, removeCommand, removeKeepingReviewStatusCommand, ban3moCommand, purgeCommand, flagCommand, copyUserIdCommand, rejectOrUnrejectCommand, messageCommand, rejectLatestAndRemoveCommand, restrictAndNotifyCommand, disablePostingCommand, disableCommentingCommand, disableMessagingCommand, disableVotingCommand, toggleAllPermissionsCommand, nextContentOrUserCommand, previousContentOrUserCommand, nextUserOrTabCommand, previousUserOrTabCommand, openOrCloseDetailViewCommand, undoMostRecentActionCommand]);

  useSupermodKeyboardCommands({
    commands,
    handleWhileInTextInputs: ['Escape'],
    allowWithSpecialKeys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'z'],
  });

  return null;
};

export default ModerationUserKeyboardHandler;
