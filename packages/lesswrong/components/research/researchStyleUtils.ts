import { safeForDarkMode } from '../hooks/defineStyles';

export const researchMono = 'var(--font-geist-mono, "source-code-pro"), ui-monospace, "SF Mono", "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace';

export const researchChatSans = 'var(--font-geist-sans, "freight-sans-pro"), GreekFallback, Calibri, "Gill Sans", "Gill Sans MT", "Helvetica Neue", Helvetica, Arial, sans-serif';

export const researchUiSans = 'var(--font-geist-sans, "freight-sans-pro"), GreekFallback, Calibri, "Gill Sans", "Gill Sans MT", "Helvetica Neue", Helvetica, Arial, sans-serif';

export function researchWarmAlpha(alpha: number): string {
  return `light-dark(rgba(68, 52, 36, ${alpha}), rgba(246, 238, 226, ${alpha}))`;
}

export function researchCanvas(_theme: ThemeType): string {
  return 'light-dark(#FAF6EE, #23201A)';
}

export function researchChatSurface(_theme: ThemeType): string {
  return 'light-dark(#FDFBF7, #2A2722)';
}

export const researchRadius = {
  xs: 6,
  sm: 8,
  md: 10,
  lg: 12,
  pill: 999,
} as const;

export function researchInputBackground(_theme: ThemeType): string {
  return 'light-dark(#FFFFFF, #302D27)';
}

export const researchEasing = 'cubic-bezier(0.4, 0, 0.2, 1)';
export const researchTransition = `120ms ${researchEasing}`;

export function researchCard(theme: ThemeType) {
  return {
    background: researchCanvas(theme),
    border: `1px solid ${researchWarmAlpha(0.08)}`,
    borderRadius: researchRadius.lg,
    cornerShape: 'squircle',
    boxShadow: `0 1px 2px ${researchWarmAlpha(0.04)}`,
  };
}

export function researchAccentTint(alpha: number) {
  return safeForDarkMode(`rgba(95, 155, 101, ${alpha})`);
}

export function researchCompactRow(theme: ThemeType) {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    width: '100%',
    boxSizing: 'border-box' as const,
    minHeight: 26,
    padding: '3px 8px',
    border: 'none',
    borderRadius: researchRadius.sm,
    background: 'transparent',
    fontFamily: researchUiSans,
    fontSize: 13,
    lineHeight: 1.3,
    textAlign: 'left' as const,
    color: theme.palette.text.primary,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    transition: `background ${researchTransition}, color ${researchTransition}`,
    '&:hover': {
      background: researchWarmAlpha(0.05),
    },
  };
}

export function researchCompactRowActive(theme: ThemeType) {
  return {
    background: researchWarmAlpha(0.07),
    '&:hover': {
      background: researchWarmAlpha(0.09),
    },
  };
}

export function researchResizeHandle(theme: ThemeType) {
  return {
    position: 'absolute' as const,
    top: 0,
    bottom: 0,
    width: 9,
    cursor: 'col-resize',
    zIndex: 2,
    '&:after': {
      content: '""',
      position: 'absolute' as const,
      top: 0,
      bottom: 0,
      left: 4,
      width: 1,
      background: 'transparent',
      transition: `background ${researchTransition}`,
    },
    '&:hover:after': {
      background: researchWarmAlpha(0.2),
    },
  };
}

export function researchResizeHandleActive(theme: ThemeType) {
  return {
    '&:after': {
      background: `${theme.palette.primary.main} !important`,
    },
  };
}
