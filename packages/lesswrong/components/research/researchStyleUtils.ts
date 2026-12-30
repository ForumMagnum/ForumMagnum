import { safeForDarkMode } from '../hooks/defineStyles';

export const researchMono = 'var(--font-geist-mono, "source-code-pro"), ui-monospace, "SF Mono", "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace';

export function researchAccentTint(alpha: number) {
  return safeForDarkMode(`rgba(95, 155, 101, ${alpha})`);
}
