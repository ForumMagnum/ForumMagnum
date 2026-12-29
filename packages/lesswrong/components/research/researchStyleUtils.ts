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

export function researchAccentTint(alpha: number) {
  return safeForDarkMode(`rgba(95, 155, 101, ${alpha})`);
}

export function researchCompactRowActive(theme: ThemeType) {
  return {
    background: researchWarmAlpha(0.07),
    '&:hover': {
      background: researchWarmAlpha(0.09),
    },
  };
}

