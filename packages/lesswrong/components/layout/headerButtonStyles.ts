import classNames from 'classnames';

/** The shape and hover highlight shared by every button in the header. */
export const HEADER_BUTTON_CLASSES = "h-9 rounded-[4px] hover:bg-grey-alpha/8 [@media_(hover:none)]:hover:bg-transparent";

/** For a button in the header that has only an icon. */
export const HEADER_ICON_BUTTON_CLASSES = classNames(HEADER_BUTTON_CLASSES, "px-3 py-1.5");
