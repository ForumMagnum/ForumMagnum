import type { CommandPaletteItem } from '@/components/common/CommandPalette';
import { useSupermodKeyboardCommands } from '@/components/hooks/useSupermodKeyboardCommands';
import type { InboxAction } from './inboxReducer';
import { getPostTagIds } from './helpers';
import { usePostReviewActions } from './usePostReviewActions';
import { useCoreTagsKeyboard } from '@/components/tagging/CoreTagsKeyboardContext';

const ModerationPostKeyboardHandler = ({
  onExitFullscreen,
  onNextPost,
  onPrevPost,
  onNextTab,
  onPrevTab,
  selectedPost,
  currentUser,
  dispatch,
}: {
  onExitFullscreen?: () => void;
  onNextPost: () => void;
  onPrevPost: () => void;
  onNextTab: () => void;
  onPrevTab: () => void;
  selectedPost: SunshinePostsList | null;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const { markAsPersonal, markAsFrontpage, moveToDraft, flagUser, isUserAlreadyFlagged } =
    usePostReviewActions(selectedPost, currentUser, dispatch);
  const coreTags = useCoreTagsKeyboard();
  const existingTagIds = getPostTagIds(selectedPost?.tagRels);

  const commands: CommandPaletteItem[] = [
    { label: 'Mark as Personal', keystroke: 'P', isDisabled: () => !selectedPost, execute: markAsPersonal },
    { label: 'Mark as Frontpage', keystroke: 'F', isDisabled: () => !selectedPost?.submitToFrontpage, execute: markAsFrontpage },
    { label: 'Move to Draft', keystroke: 'D', isDisabled: () => !selectedPost, execute: moveToDraft },
    { label: 'Flag User', keystroke: 'U', isDisabled: () => !selectedPost?.user || isUserAlreadyFlagged, execute: flagUser },
    { label: 'Next Post', keystroke: 'ArrowDown', isDisabled: () => false, execute: onNextPost },
    { label: 'Previous Post', keystroke: 'ArrowUp', isDisabled: () => false, execute: onPrevPost },
    { label: 'Next Tab', keystroke: 'ArrowRight', isDisabled: () => false, execute: onNextTab },
    { label: 'Previous Tab', keystroke: 'ArrowLeft', isDisabled: () => false, execute: onPrevTab },
  ];

  if (coreTags?.onTagSelected && coreTags.onTagRemoved) {
    for (const { tagId, tagName, shortcut } of coreTags.coreTagsWithShortcuts) {
      const applied = existingTagIds.includes(tagId);
      const toggle = applied ? coreTags.onTagRemoved : coreTags.onTagSelected;
      commands.push({
        label: applied ? `Remove ${tagName}` : `Add ${tagName}`,
        keystroke: shortcut,
        isDisabled: () => !selectedPost,
        execute: () => toggle({ tagId, tagName }, existingTagIds),
      });
    }
  }

  if (onExitFullscreen) {
    commands.push({ label: 'Exit fullscreen', keystroke: 'Escape', isDisabled: () => false, execute: onExitFullscreen });
  }

  useSupermodKeyboardCommands({
    commands,
    allowWithSpecialKeys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
  });

  return null;
};

export default ModerationPostKeyboardHandler;

