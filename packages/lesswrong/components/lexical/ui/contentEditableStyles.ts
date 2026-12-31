import { defineStyles } from '@/components/hooks/defineStyles';

const TABLE_SCROLL_FADE_WIDTH = 40;

export const contentEditableStyles = defineStyles('LexicalContentEditable',(theme: ThemeType) => ({
  root: {
    border: 0,
    display: 'block',
    position: 'relative',
    outline: 0,
    minHeight: 'var(--lexical-content-editable-min-height, 150px)',
    height: '100%',
    '& hr': {
      height: 'auto',
    },
    // Lexical wraps each table in this (see TablePlugin's hasHorizontalScroll)
    // so that wide tables scroll horizontally.
    '& .table-scrollable-wrapper': {
      overflowX: 'auto',
    },
    // Fade out whichever edges have more table beyond them. These classes are
    // maintained by TableScrollShadowPlugin.
    '& .table-scroll-right': {
      maskImage: `linear-gradient(to right, ${theme.palette.text.alwaysBlack} calc(100% - ${TABLE_SCROLL_FADE_WIDTH}px), transparent)`,
    },
    '& .table-scroll-left': {
      maskImage: `linear-gradient(to left, ${theme.palette.text.alwaysBlack} calc(100% - ${TABLE_SCROLL_FADE_WIDTH}px), transparent)`,
    },
    '& .table-scroll-middle': {
      maskImage: `linear-gradient(to right, transparent, ${theme.palette.text.alwaysBlack} ${TABLE_SCROLL_FADE_WIDTH}px, ${theme.palette.text.alwaysBlack} calc(100% - ${TABLE_SCROLL_FADE_WIDTH}px), transparent)`,
    },
  },
  rootComment: {
    minHeight: 'var(--lexical-comment-min-height, 60px)',
  },
  placeholder: {
    fontSize: 'inherit',
    color: theme.palette.grey[550],
    position: 'absolute',
    top: 0,
    userSelect: 'none',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    display: 'block',
    pointerEvents: 'none',
  },
  placeholderComment: {
    fontSize: 14,
    top: 'var(--lexical-comment-placeholder-top, 0px)',
    left: 'var(--lexical-comment-placeholder-left, 0px)',
    transform: 'var(--lexical-comment-placeholder-transform, none)',
    whiteSpace: 'normal',
  },
}));

export type LexicalContentEditableStyles = typeof contentEditableStyles;
