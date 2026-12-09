import { breakpoints } from "@/lib/breakpoints";

export const TAILWIND_CLASS_PREFIX = "tw:";

export const isTailwindClassName = (className: string) => className.startsWith(TAILWIND_CLASS_PREFIX);

const camelToKebab = (key: string) => key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

function paletteTokens<K extends string>(tokenPrefix: string, paletteSection: Record<K, string>, keys: K[]) {
  return Object.fromEntries(keys.map(key => [`${tokenPrefix}${camelToKebab(key)}`, paletteSection[key]]));
}

function getPaletteTokens(palette: ThemePalette): Record<string, string> {
  return {
    ...paletteTokens("text-color-", palette.text, [
      "normal", "primary", "secondary", "dim", "dim2", "dim3", "dim4", "dim40", "dim55", "dim60",
      "slightlyDim2", "maxIntensity", "alwaysWhite", "alwaysBlack", "invertedBackgroundText", "warning",
    ]),
    ...paletteTokens("background-color-", palette.background, [
      "default", "paper", "pageActiveAreaBackground", "translucentBackground", "primaryTranslucent",
      "warningTranslucent", "diffInserted", "diffDeleted", "hover",
    ]),
    ...paletteTokens("background-color-panel-", palette.panelBackground, [
      "default", "hoverHighlightGrey", "darken02", "darken04", "darken05", "darken08", "darken10", "translucent",
    ]),
    ...paletteTokens("color-primary-", palette.primary, ["main", "dark", "light"]),
    ...paletteTokens("color-error-", palette.error, ["main", "dark", "light"]),
    ...paletteTokens("color-lw-tertiary-", palette.lwTertiary, ["main", "dark"]),
    ...paletteTokens("color-link-", palette.link, ["color", "visited", "dim"]),
    ...Object.fromEntries(Object.entries(palette.grey).map(([shade, color]) => [`color-grey-${shade}`, color])),
    "color-grey-alpha": palette.greyAlpha(1),
    "color-inverse-grey-alpha": palette.inverseGreyAlpha(1),
    "font-sans": palette.fonts.sansSerifStack,
    "font-serif": palette.fonts.serifStack,
    "font-header": palette.fonts.headerStack,
  };
}

/**
 * Values for the theme-dependent Tailwind tokens, as CSS variables. These are
 * in the JSS global styles rather than in Tailwind's static stylesheet because
 * they vary by forum type and by user theme, which JSS already handles. It also
 * keeps `light-dark()` out of the static stylesheet: browserslist makes the
 * bundler rewrite it into variables that are set on <body>, so if it were
 * declared on :root (which is where Tailwind puts theme variables) it would
 * resolve to an invalid color.
 */
export function getTailwindPaletteVariables(theme: ThemeType): Record<string, string> {
  return Object.fromEntries(
    Object.entries(getPaletteTokens(theme.palette)).map(([token, value]) => [`--lw-${token}`, value])
  );
}

function getStaticTokens(theme: ThemeType): Record<string, string> {
  const { typography, borderRadius } = theme;
  return {
    // Tailwind's default scales are in rem, but <html> has a font size of 13px
    // here (and an unknown one in email clients), so everything is in px.
    "spacing": "4px",
    "breakpoint-sm": `${breakpoints.values.sm}px`,
    "breakpoint-md": `${breakpoints.values.md}px`,
    "breakpoint-lg": `${breakpoints.values.lg}px`,
    "breakpoint-xl": `${breakpoints.values.xl}px`,
    "text-body1": `${typography.body1.fontSize}px`,
    "text-body1--line-height": String(typography.body1.lineHeight),
    "text-body2": `${typography.body2.fontSize}px`,
    "text-body2--line-height": String(typography.body2.lineHeight),
    "text-small": `${typography.smallText.fontSize}px`,
    "text-small--line-height": String(typography.smallText.lineHeight),
    "text-tiny": `${typography.tinyText.fontSize}px`,
    "text-tiny--line-height": String(typography.tinyText.lineHeight),
    "font-weight-normal": "400",
    "font-weight-medium": "500",
    "font-weight-semibold": "600",
    "font-weight-bold": "700",
    "radius-sm": `${borderRadius.small}px`,
  };
}

/**
 * The Tailwind theme, in Tailwind's CSS configuration syntax. This is shared
 * between the site's stylesheet, which gets it through a generated file (see
 * themes/tailwind.css), and emails, which compile it when rendering. It doesn't
 * include Tailwind's default theme, so utilities outside of these tokens (like
 * `tw:bg-red-500`) don't generate anything.
 */
export function getTailwindThemeCss(theme: ThemeType): string {
  const paletteDeclarations = Object.keys(getPaletteTokens(theme.palette))
    .map(token => `  --${token}: var(--lw-${token});`);
  const staticDeclarations = Object.entries(getStaticTokens(theme))
    .map(([token, value]) => `  --${token}: ${value};`);

  return [
    "@theme inline prefix(tw) {",
    ...staticDeclarations,
    ...paletteDeclarations,
    "}",
    "@custom-variant dark {",
    "  &:where(.theme-dark, .theme-dark *) { @slot; }",
    "  @media (prefers-color-scheme: dark) {",
    "    &:where(.theme-auto, .theme-auto *) { @slot; }",
    "  }",
    "}",
    "",
  ].join("\n");
}
