import { defineStyles } from '@/components/hooks/defineStyles';
import {
  researchAccentTint, researchCanvas, researchInputBackground, researchMono, researchRadius, researchTransition, researchUiSans, researchWarmAlpha,
} from './researchStyleUtils';

// Shared by the components of the research UI. The name has to sort after
// "ContentStyles", because chatProse overrides those styles.
export const researchSharedStyles = defineStyles("ResearchShared", (theme: ThemeType) => ({
  scrollbars: {
    scrollbarWidth: 'thin',
    scrollbarColor: `${researchWarmAlpha(0.18)} transparent`,
    '&::-webkit-scrollbar': {
      width: 9,
      height: 9,
    },
    '&::-webkit-scrollbar-thumb': {
      background: researchWarmAlpha(0.16),
      borderRadius: researchRadius.pill,
      border: '2px solid transparent',
      backgroundClip: 'padding-box',
    },
    '&:hover::-webkit-scrollbar-thumb': {
      background: researchWarmAlpha(0.26),
      backgroundClip: 'padding-box',
    },
    '&::-webkit-scrollbar-track': {
      background: 'transparent',
    },
  },
  eyebrow: {
    fontFamily: researchMono,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: theme.palette.text.dim,
  },
  textInput: {
    width: '100%',
    boxSizing: 'border-box',
    border: `1px solid ${researchWarmAlpha(0.1)}`,
    borderRadius: researchRadius.md,
    cornerShape: 'squircle',
    padding: '10px 13px',
    fontSize: 14,
    lineHeight: 1.4,
    color: theme.palette.text.primary,
    background: researchInputBackground(theme),
    fontFamily: researchUiSans,
    outline: 'none',
    transition: `border-color ${researchTransition}, box-shadow ${researchTransition}, background ${researchTransition}`,
    '&:hover': {
      borderColor: researchWarmAlpha(0.2),
    },
    '&:focus': {
      // Global styles zero out input borders on focus; restate the full border
      // (plus a soft sage focus ring) or the edge disappears.
      borderColor: theme.palette.primary.main,
      boxShadow: `0 0 0 3px ${researchAccentTint(0.16)}`,
    },
    '&::placeholder': { color: researchWarmAlpha(0.32) },
    '&:disabled': {
      background: researchWarmAlpha(0.04),
      color: theme.palette.text.dim,
      cursor: 'not-allowed',
    },
  },
  primaryButton: {
    appearance: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    border: 'none',
    borderRadius: researchRadius.md,
    cornerShape: 'squircle',
    padding: '8px 16px',
    fontSize: 13,
    fontWeight: 600,
    fontFamily: researchUiSans,
    lineHeight: 1.2,
    background: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: `background ${researchTransition}, box-shadow ${researchTransition}, transform ${researchTransition}`,
    boxShadow: `0 1px 2px ${researchWarmAlpha(0.12)}`,
    '&:hover': {
      background: theme.palette.primary.dark,
    },
    '&:active': {
      transform: 'translateY(0.5px)',
    },
    '&:disabled': {
      background: researchWarmAlpha(0.1),
      color: theme.palette.text.dim,
      boxShadow: 'none',
      cursor: 'not-allowed',
    },
  },
  ghostButton: {
    appearance: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    border: `1px solid ${researchWarmAlpha(0.14)}`,
    borderRadius: researchRadius.md,
    cornerShape: 'squircle',
    padding: '7px 14px',
    fontSize: 13,
    fontWeight: 500,
    fontFamily: researchUiSans,
    lineHeight: 1.2,
    background: researchCanvas(theme),
    color: theme.palette.text.primary,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: `border-color ${researchTransition}, background ${researchTransition}`,
    '&:hover': {
      borderColor: researchWarmAlpha(0.24),
      background: researchWarmAlpha(0.03),
    },
    '&:disabled': {
      opacity: 0.5,
      cursor: 'not-allowed',
    },
  },
  card: {
    background: researchCanvas(theme),
    border: `1px solid ${researchWarmAlpha(0.08)}`,
    borderRadius: researchRadius.lg,
    cornerShape: 'squircle',
    boxShadow: `0 1px 2px ${researchWarmAlpha(0.04)}`,
  },
  compactRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    width: '100%',
    boxSizing: 'border-box',
    minHeight: 26,
    padding: '3px 8px',
    border: 'none',
    borderRadius: researchRadius.sm,
    background: 'transparent',
    fontFamily: researchUiSans,
    fontSize: 13,
    lineHeight: 1.3,
    textAlign: 'left',
    color: theme.palette.text.primary,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    transition: `background ${researchTransition}, color ${researchTransition}`,
    '&:hover': {
      background: researchWarmAlpha(0.05),
    },
  },
  compactRowActive: {
    background: researchWarmAlpha(0.07),
    '&:hover': {
      background: researchWarmAlpha(0.09),
    },
  },
  chatProse: {
    marginTop: 0,
    marginBottom: 0,
    '& p': {
      marginTop: 0,
      marginBottom: '0.55em',
    },
    '& p:last-child, & ul:last-child, & ol:last-child, & blockquote:last-child, & pre:last-child': {
      marginBottom: 0,
    },
    '& ul, & ol': {
      marginTop: 0,
      marginBottom: '0.55em',
    },
    '& li, & blockquote': {
      fontSize: 'inherit',
      lineHeight: 'inherit',
      fontFamily: 'inherit',
    },
    '& h1, & h2, & h3, & h4, & h5, & h6': {
      fontSize: '1.1em',
      lineHeight: 1.4,
      margin: '0.8em 0 0.4em',
      fontWeight: 600,
      fontFamily: 'inherit',
      color: 'inherit',
    },
  },
}), { stylePriority: -1 });
