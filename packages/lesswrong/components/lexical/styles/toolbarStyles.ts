import { defineStyles } from '@/components/hooks/defineStyles';

// Shared by the parts of the toolbar in Lexical editors
export const lexicalToolbarStyles = defineStyles("LexicalToolbar", (theme: ThemeType) => ({
  item: {
    border: 0,
    display: 'flex',
    background: 'none',
    borderRadius: 10,
    padding: 8,
    cursor: 'pointer',
    verticalAlign: 'middle',
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'space-between',
    '&:disabled': {
      cursor: 'not-allowed',
    },
    '&:hover:not(:disabled)': {
      backgroundColor: theme.palette.grey[200],
    },
    '&:focus': {
      outline: `2px solid ${theme.palette.primary.main}`,
    },
  },
  // For bold, italic, etc
  formatIcon: {
    display: 'flex',
    width: 18,
    height: 18,
    opacity: 0.6,
    verticalAlign: '-0.25em',
  },
}), { stylePriority: -1 });
