import classNames from 'classnames';

// Shared by the menus that pop up while typing in Lexical editors
export const LEXICAL_TYPEAHEAD_POPOVER_CLASSES = classNames(
  "relative z-command-palette rounded-[8px] bg-grey-0 shadow-[0_5px_10px_--alpha(var(--lw-color-grey-alpha)/30%)]",
  // Popovers are portaled outside the page's styled content, so they don't
  // inherit the site font
  "font-sans",
);

export const LEXICAL_TYPEAHEAD_LIST_CLASSES = classNames(
  "m-0 scrollbar-none list-none overflow-y-scroll rounded-[8px] p-0 [&::-webkit-scrollbar]:hidden",
  // Items are 36px tall (8px padding top and bottom, 20px line height).
  // The scrollbar is hidden, so cut the last visible item in half to make
  // it visibly scrollable.
  "max-h-[198px]",
);

export const LEXICAL_TYPEAHEAD_LIST_ITEM_CLASSES = "m-0 min-w-[180px] cursor-pointer rounded-[8px] outline-none [&.selected]:bg-grey-200";
export const LEXICAL_TYPEAHEAD_ITEM_CLASSES = "m-0 flex shrink-0 cursor-pointer flex-row content-center rounded-[8px] border-none bg-grey-0 p-2 text-[15px] leading-4 text-grey-1000 first:rounded-t-[8px] first:rounded-b-none last:rounded-t-none last:rounded-b-[8px] hover:bg-grey-200";
