import { breakpoints } from "@/lib/breakpoints";

const containerBreakpoints = [breakpoints.values.sm, breakpoints.values.md, breakpoints.values.lg, breakpoints.values.xl];

/**
 * Utilities that Tailwind never generates here under their usual names, because
 * those are already class names on markup that we don't write. Tailwind's rules
 * are global, so each of these would restyle that markup: CKEditor wraps tables
 * in `figure.table`; Excalidraw has a `.container` in one of its dialogs and a
 * `.static` canvas; `size-full` is on images in posts imported from WordPress;
 * and `text-justify` is on paragraphs in a few old imported posts. It goes the
 * other way too: Lexical has a global `.table-cell` rule, which anything using
 * that utility would pick up.
 *
 * Each one is available as an alias with a `tw-` prefix (`tw-table`), which is
 * defined with the declarations here; they're the same as Tailwind's. A lint
 * rule points from the usual name to the alias.
 *
 * Before using a utility-like class name on markup that doesn't come from our
 * components (or allowing one in `sanitize`), add it here.
 */
const blockedUtilityDeclarations: Record<string, string> = {
  "table": "display: table;",
  "table-cell": "display: table-cell;",
  "container": [
    "width: 100%;",
    ...containerBreakpoints.map(width => `@media (width >= ${width}px) { max-width: ${width}px; }`),
  ].join(" "),
  "static": "position: static;",
  "size-full": "width: 100%; height: 100%;",
  "text-justify": "text-align: justify;",
};

export const tailwindBlockedUtilities = Object.keys(blockedUtilityDeclarations);

export const getTailwindBlockedUtilityAlias = (utility: string) => `tw-${utility}`;

const camelToKebab = (key: string) => key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

function paletteTokens<K extends string>(tokenPrefix: string, paletteSection: Record<K, string>, keys: K[]) {
  return Object.fromEntries(keys.map(key => [`${tokenPrefix}${camelToKebab(key)}`, paletteSection[key]]));
}

function getPaletteTokens(palette: ThemePalette): Record<string, string> {
  return {
    ...paletteTokens("text-color-", palette.text, [
      "normal", "primary", "secondary", "dim", "dim2", "dim3", "dim4", "dim40", "dim55", "dim60",
      "slightlyDim2", "maxIntensity", "alwaysWhite", "alwaysBlack", "invertedBackgroundText", "warning",
      "bannerAdOverlay",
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
    "font-sans": palette.fontStacks.sans,
    "font-serif": palette.fontStacks.serif,
    "font-header": palette.fontStacks.header,
    "font-mono": palette.fontStacks.mono,
  };
}

/**
 * CSS variables for everything in `theme.typography` and the Tailwind theme that
 * depends on the forum type or the user's theme. These are in the JSS global
 * styles rather than in Tailwind's static stylesheet because they vary by forum
 * type and by user theme, which JSS already handles. It also
 * keeps `light-dark()` out of the static stylesheet: browserslist makes the
 * bundler rewrite it into variables that are set on <body>, so if it were
 * declared on :root (which is where Tailwind puts theme variables) it would
 * resolve to an invalid color.
 */
export function getThemeVariables(theme: ThemeType): Record<string, string> {
  const paletteVariables = Object.entries(getPaletteTokens(theme.palette))
    .map(([token, value]) => [`--lw-${token}`, value]);
  return {
    ...Object.fromEntries(paletteVariables),
    "--lw-content-numerals": theme.isAF ? "lining-nums" : "normal",
    "--lw-comment-bold-weight": theme.isAF ? "bolder" : "600",
    "--lw-display-weight": theme.isAF ? "500" : "400",
  };
}

const typographyUtilityStyles = [
  "body1", "body2", "smallText", "tinyText", "commentStyle", "postStyle", "contentNumerals", "contentNotice",
  "display0", "display1", "display2", "display3", "display4", "headline", "title", "subheading", "subtitle",
  "chapterTitle", "largeChapterTitle", "code", "smallCaps",
] as const;

const getTypographyUtilityName = (key: string) => `type-${camelToKebab(key.replace(/Style$/, ""))}`;

function styleToCssDeclarations(style: Record<string, string|number>): string {
  const isUnitless = (property: string) => property === "fontWeight" || property === "lineHeight";
  return Object.entries(style)
    .map(([property, value]) => [camelToKebab(property), typeof value === "number" && !isUnitless(property) ? `${value}px` : value])
    .map(([property, value]) => `${property}: ${value};`)
    .join(" ");
}

function assertVariablesAreDefined(css: string, variables: Record<string, string>) {
  for (const [, name] of css.matchAll(/var\((--[\w-]+)/g)) {
    if (!(name in variables)) {
      throw new Error(`theme.typography uses ${name}, which isn't in getThemeVariables`);
    }
  }
}

/**
 * Shared classes for the text styles in `theme.typography`: `type-body2` for
 * `body2`, `type-comment` for `commentStyle`, and so on. Anything set in a
 * component's JSS, or by a utility for a single property (`text-dim`), takes
 * precedence over them.
 */
function getTypographyUtilities(theme: ThemeType): string[] {
  const themeVariables = getThemeVariables(theme);
  return typographyUtilityStyles.map(key => {
    const declarations = styleToCssDeclarations(theme.typography[key]);
    assertVariablesAreDefined(declarations, themeVariables);
    return `@utility ${getTypographyUtilityName(key)} { ${declarations} }`;
  });
}

// Named after their keys in `theme.typography`. Not `text-small` or
// `text-tiny`, which are CKEditor's font size classes.
const typographyTextSizes = ["body1", "body2", "smallText", "tinyText"] as const;

function getStaticTokens(theme: ThemeType): Record<string, string> {
  const { typography, borderRadius } = theme;
  const textSizeTokens = typographyTextSizes.flatMap(key => [
    [`text-${camelToKebab(key)}`, `${typography[key].fontSize}px`],
    [`text-${camelToKebab(key)}--line-height`, String(typography[key].lineHeight)],
  ]);
  return {
    // Tailwind's default scales are in rem, but <html> has a font size of 13px
    // here (and an unknown one in email clients), so everything is in px.
    "spacing": "4px",
    "breakpoint-sm": `${breakpoints.values.sm}px`,
    "breakpoint-md": `${breakpoints.values.md}px`,
    "breakpoint-lg": `${breakpoints.values.lg}px`,
    "breakpoint-xl": `${breakpoints.values.xl}px`,
    ...Object.fromEntries(textSizeTokens),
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
 * `bg-red-500`) don't generate anything.
 */
export function getTailwindThemeCss(theme: ThemeType): string {
  const paletteDeclarations = Object.keys(getPaletteTokens(theme.palette))
    .map(token => `  --${token}: var(--lw-${token});`);
  const staticDeclarations = Object.entries(getStaticTokens(theme))
    .map(([token, value]) => `  --${token}: ${value};`);

  return [
    "@theme inline {",
    ...staticDeclarations,
    ...paletteDeclarations,
    "}",
    `@source not inline("${tailwindBlockedUtilities.join(" ")}");`,
    ...tailwindBlockedUtilities.map(utility =>
      `@utility ${getTailwindBlockedUtilityAlias(utility)} { ${blockedUtilityDeclarations[utility]} }`
    ),
    ...getTypographyUtilities(theme),
    "@custom-variant hover (&:hover);",
    "@custom-variant dark {",
    "  &:where(.theme-dark, .theme-dark *) { @slot; }",
    "  @media (prefers-color-scheme: dark) {",
    "    &:where(.theme-auto, .theme-auto *) { @slot; }",
    "  }",
    "}",
    "",
  ].join("\n");
}
