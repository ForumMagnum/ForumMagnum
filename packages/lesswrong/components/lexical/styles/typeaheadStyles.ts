import { defineStyles } from '@/components/hooks/defineStyles';

// Shared by the menus that pop up while typing in Lexical editors
export const typeaheadStyles = defineStyles("LexicalTypeahead", (theme: ThemeType) => ({
  popover: {
    // Popovers are portaled outside the page's styled content, so they don't
    // inherit the site font
    fontFamily: theme.palette.fonts.sansSerifStack,
    background: theme.palette.grey[0],
    boxShadow: `0px 5px 10px ${theme.palette.greyAlpha(0.3)}`,
    borderRadius: 8,
    position: 'relative',
    zIndex: theme.zIndexes.commandPalette,
  },
  list: {
    padding: 0,
    listStyle: 'none',
    margin: 0,
    borderRadius: 8,
    // Items are 36px tall (8px padding top and bottom, 20px line height).
    // The scrollbar is hidden, so cut the last visible item in half to make
    // it visibly scrollable.
    maxHeight: 36 * 5.5,
    overflowY: 'scroll',
    // Hide scrollbar
    '&::-webkit-scrollbar': {
      display: 'none',
    },
    msOverflowStyle: 'none',
    scrollbarWidth: 'none',
  },
  listItem: {
    margin: 0,
    minWidth: 180,
    fontSize: 14,
    outline: 'none',
    cursor: 'pointer',
    borderRadius: 8,
    '&.selected': {
      background: theme.palette.grey[200],
    },
  },
  item: {
    margin: 0,
    padding: 8,
    color: theme.palette.grey[1000],
    cursor: 'pointer',
    lineHeight: '16px',
    fontSize: 15,
    display: 'flex',
    alignContent: 'center',
    flexDirection: 'row',
    flexShrink: 0,
    backgroundColor: theme.palette.grey[0],
    borderRadius: 8,
    border: 0,
    '&:first-child': {
      borderRadius: '8px 8px 0 0',
    },
    '&:last-child': {
      borderRadius: '0 0 8px 8px',
    },
    '&:hover': {
      backgroundColor: theme.palette.grey[200],
    },
  },
  itemText: {
    display: 'flex',
    lineHeight: '20px',
    flexGrow: 1,
    minWidth: 150,
  },
  itemIcon: {
    display: 'flex',
    width: 18,
    height: 18,
    userSelect: 'none',
    marginRight: 8,
    marginTop: 2,
    lineHeight: '16px',
    backgroundSize: 'contain',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
  },
}), { stylePriority: -1 });
