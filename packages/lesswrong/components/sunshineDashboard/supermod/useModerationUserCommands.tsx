import { useCallback, useMemo } from 'react';
import type { CommandPaletteItem } from '@/components/common/CommandPalette';
import moment from 'moment';
import type { InboxAction, UndoHistoryItem } from './inboxReducer';
import { useUserContentPermissions } from './useUserContentPermissions';
import { useModerationUserActions } from './useModerationUserActions';
import { areAllContentPermissionsDisabled, getModerationContentItems, isMapPin, isPost, type ContentItem } from './helpers';
import { useMessages } from '@/components/common/withMessages';
import { useRerunLlmCheck } from './useRerunLlmCheck';

function canRerunLlmCheck(selectedContent?: ContentItem) {
  if (!selectedContent) return false;
  const ace = selectedContent.automatedContentEvaluations;
  return !ace || ace.pangramScore === null;
}

/** Keyboard commands that act on a user, for any view that shows one */
export function useModerationUserCommands({
  selectedUser,
  selectedContentIndex,
  isDetailView,
  currentUser,
  addToUndoQueue,
  undoQueue,
  dispatch,
}: {
  selectedUser: SunshineUsersList | null;
  selectedContentIndex: number;
  isDetailView: boolean;
  currentUser: UsersCurrent;
  addToUndoQueue: (actionLabel: string, executeAction: () => Promise<void>) => void;
  undoQueue: UndoHistoryItem[];
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) {
  const { flash } = useMessages();

  const {
    handleReview,
    handleApproveCurrentOnly,
    handleSnoozeChoice,
    handleRejectContentAndRemove,
    handleRestrictAndNotify,
    handleRemoveNeedsReview,
    handleRemoveKeepingReviewStatus,
    handlePurge,
    handleFlag,
    updateUserWithNote,
    posts,
    comments,
  } = useModerationUserActions({ selectedUser, currentUser, addToUndoQueue, dispatch });

  const {
    toggleDisablePosting,
    toggleDisableCommenting,
    toggleDisableMessaging,
    toggleDisableVoting,
    toggleAllPermissions,
  } = useUserContentPermissions(selectedUser, dispatch);
  
  const allContent = useMemo(
    () => selectedUser ? getModerationContentItems(selectedUser, posts, comments) : [],
    [selectedUser, posts, comments],
  );

  const selectedContent = useMemo<ContentItem | undefined>(() => {
    const selectedItem = allContent[selectedContentIndex];
    return selectedItem && !isMapPin(selectedItem) ? selectedItem : undefined;
  }, [allContent, selectedContentIndex]);

  const selectedContentId = selectedContent?._id ?? null;
  const selectedContentCollectionName = selectedContent ? (isPost(selectedContent) ? 'Posts' as const : 'Comments' as const) : 'Posts' as const;
  const { handleRerunLlmCheck, isRunningLlmCheck } = useRerunLlmCheck(selectedContentId, selectedContentCollectionName, dispatch);

  const handleBan = useCallback(() => {
    if (!selectedUser) return;
    const banMonths = 3;
    if (!confirm(`Ban this user for ${banMonths} months?`)) return;

    updateUserWithNote({
      sunshineFlagged: false,
      reviewedByUserId: currentUser._id,
      needsReview: false,
      reviewedAt: new Date(),
      banned: moment().add(banMonths, 'months').toDate(),
    }, 'Ban', 'Banned 3mo');
  }, [selectedUser, currentUser, updateUserWithNote]);

  const handleCopyUserId = useCallback(async () => {
    if (!selectedUser) return;
    
    try {
      await navigator.clipboard.writeText(selectedUser._id);
      flash({ messageString: "userId copied!" });
    } catch (err) {
      flash({ messageString: "Failed to copy userId" });
    }
  }, [selectedUser, flash]);

  const handleUndoMostRecent = useCallback(() => {
    if (undoQueue.length === 0) return;
    
    // Get the most recent item (last in array since we append)
    const mostRecentItem = undoQueue[undoQueue.length - 1];
    dispatch({ type: 'UNDO_ACTION', userId: mostRecentItem.user._id });
    flash({ messageString: `Undid: ${mostRecentItem.actionLabel}` });
  }, [undoQueue, dispatch, flash]);

  const rerunLlmCheckCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Rerun LLM Check',
    keystroke: 'L',
    isDisabled: () => !isDetailView || !selectedContent || !canRerunLlmCheck(selectedContent) || isRunningLlmCheck,
    execute: handleRerunLlmCheck,
  }), [isDetailView, selectedContent, isRunningLlmCheck, handleRerunLlmCheck]);

  const approveCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Approve',
    keystroke: 'A',
    isDisabled: () => !selectedUser,
    execute: handleReview,
  }), [selectedUser, handleReview]);

  const approveCurrentOnlyCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Approve Current Content Only',
    keystroke: 'Shift+A',
    isDisabled: () => !selectedUser,
    execute: handleApproveCurrentOnly,
  }), [selectedUser, handleApproveCurrentOnly]);

  const snoozeChoiceCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Snooze (1, 3, 5, 10 or any 1–9)',
    keystroke: 'S',
    isDisabled: () => !selectedUser,
    execute: handleSnoozeChoice,
  }), [selectedUser, handleSnoozeChoice]);

  const removeCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Remove',
    keystroke: 'Q',
    isDisabled: () => !selectedUser,
    execute: handleRemoveNeedsReview,
  }), [selectedUser, handleRemoveNeedsReview]);

  const removeKeepingReviewStatusCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Remove, Keeping Review Status',
    keystroke: 'Shift+Q',
    isDisabled: () => !selectedUser,
    execute: handleRemoveKeepingReviewStatus,
  }), [selectedUser, handleRemoveKeepingReviewStatus]);

  const ban3moCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Ban 3mo',
    keystroke: 'B',
    isDisabled: () => !selectedUser,
    execute: handleBan,
  }), [selectedUser, handleBan]);

  const purgeCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Purge',
    keystroke: 'P',
    isDisabled: () => !selectedUser,
    execute: handlePurge,
  }), [selectedUser, handlePurge]);

  const flagCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Flag',
    keystroke: 'F',
    isDisabled: () => !selectedUser,
    execute: handleFlag,
  }), [selectedUser, handleFlag]);

  const copyUserIdCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Copy User ID',
    keystroke: 'U',
    isDisabled: () => !selectedUser,
    execute: handleCopyUserId,
  }), [selectedUser, handleCopyUserId]);

  const rejectLatestAndRemoveCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Reject Latest & Remove',
    keystroke: 'X',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: handleRejectContentAndRemove,
  }), [isDetailView, selectedUser, handleRejectContentAndRemove]);

  const restrictAndNotifyCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Reject Latest, Restrict, & Notify',
    keystroke: 'Shift+R',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: handleRestrictAndNotify,
  }), [isDetailView, selectedUser, handleRestrictAndNotify]);

  const disablePostingCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Disable Posting',
    keystroke: 'D',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: toggleDisablePosting,
  }), [isDetailView, selectedUser, toggleDisablePosting]);

  const disableCommentingCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Disable Commenting',
    keystroke: 'C',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: toggleDisableCommenting,
  }), [isDetailView, selectedUser, toggleDisableCommenting]);

  const disableMessagingCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Disable Messaging',
    keystroke: 'Shift+M',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: toggleDisableMessaging,
  }), [isDetailView, selectedUser, toggleDisableMessaging]);

  const disableVotingCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Disable Voting',
    keystroke: 'V',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: toggleDisableVoting,
  }), [isDetailView, selectedUser, toggleDisableVoting]);

  const toggleAllPermissionsCommand: CommandPaletteItem = useMemo(() => ({
    label: selectedUser && areAllContentPermissionsDisabled(selectedUser) ? 'Enable Permissions' : 'Disable Permissions',
    keystroke: 'Shift+P',
    isDisabled: () => !isDetailView || !selectedUser,
    execute: toggleAllPermissions,
  }), [isDetailView, selectedUser, toggleAllPermissions]);

  const undoMostRecentActionCommand: CommandPaletteItem = useMemo(() => ({
    label: 'Undo Most Recent Action',
    keystroke: 'Ctrl+Z',
    isDisabled: () => undoQueue.length === 0,
    execute: handleUndoMostRecent,
  }), [handleUndoMostRecent, undoQueue.length]);

  const commands = useMemo(() => ({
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
  }), [rerunLlmCheckCommand, approveCommand, approveCurrentOnlyCommand, snoozeChoiceCommand, removeCommand, removeKeepingReviewStatusCommand, ban3moCommand, purgeCommand, flagCommand, copyUserIdCommand, rejectLatestAndRemoveCommand, restrictAndNotifyCommand, disablePostingCommand, disableCommentingCommand, disableMessagingCommand, disableVotingCommand, toggleAllPermissionsCommand, undoMostRecentActionCommand]);

  return { allContent, selectedContent, commands };
}
