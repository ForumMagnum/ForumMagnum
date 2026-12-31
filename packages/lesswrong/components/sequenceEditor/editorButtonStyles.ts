import classNames from 'classnames';

// Button styles shared by the sequence editor's bottom bar and description
// editor, following the post editor's bottom bar (MobileEditorBottomBar).
const BUTTON_CLASSES = "cursor-pointer rounded-[8px] px-4 py-2 font-sans text-[14px] font-medium disabled:cursor-default disabled:opacity-45";
export const SEQUENCE_EDITOR_BUTTON_PRIMARY_CLASSES = classNames(BUTTON_CLASSES, "border-none bg-always-primary text-always-white hover:enabled:bg-primary-dark");
export const SEQUENCE_EDITOR_BUTTON_SECONDARY_CLASSES = classNames(BUTTON_CLASSES, "border border-grey-alpha/14 bg-transparent text-grey-alpha/68 hover:enabled:bg-grey-alpha/4");
