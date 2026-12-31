import { breakpoints } from "@/lib/breakpoints";
import { CENTRAL_COLUMN_WIDTH, MAX_COLUMN_WIDTH } from "@/components/posts/PostsPage/constants";
import mapKeys from "lodash/mapKeys";
import mapValues from "lodash/mapValues";
import omit from "lodash/omit";
import pick from "lodash/pick";
import { defaultTypography } from "./createThemeDefaults";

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

function tokens(tokenPrefix: string, themeSection: Record<string, string>) {
  return Object.fromEntries(Object.entries(themeSection).map(([key, value]) => [`${tokenPrefix}${camelToKebab(key)}`, value]));
}

function getPaletteTokens(palette: ThemePalette): Record<string, string> {
  return {
    ...tokens("text-color-", omit(palette.text, "debateComment", "alwaysWhite", "alwaysBlack")),
    "text-color-header": palette.header.text,
    "text-color-tab-inactive": palette.tab.inactive.text,
    "text-color-tab-inactive-hover": palette.tab.inactive.hover.text,
    "text-color-ultra-feed-dim": palette.ultraFeed.dim,
    ...tokens("background-color-", omit(palette.background, "transparent")),
    ...tokens("background-color-panel-", omit(palette.panelBackground, "placeholderGradient")),
    "background-color-tab-active": palette.tab.active.background,
    "background-color-tab-active-hover": palette.tab.active.hover.background,
    ...tokens("background-color-", omit(palette.buttons, "imageUpload")),
    "background-color-image-upload": palette.buttons.imageUpload.background,
    "background-color-image-upload-hover": palette.buttons.imageUpload.hoverBackground,
    "background-color-ultra-feed-read-background": palette.ultraFeed.readBackground,
    "background-color-ultra-feed-read-background-mobile": palette.ultraFeed.readBackgroundMobile,
    "background-color-selected-anti-reaction": palette.namesAttachedReactions.selectedAnti,
    "background-image-placeholder-gradient": palette.panelBackground.placeholderGradient,
    ...tokens("color-", pick(palette.text, "alwaysWhite", "alwaysBlack")),
    ...tokens("color-primary-", palette.primary),
    ...tokens("color-secondary-", palette.secondary),
    ...tokens("color-error-", palette.error),
    ...tokens("color-warning-", palette.warning),
    ...tokens("color-lw-tertiary-", palette.lwTertiary),
    ...tokens("color-link-", palette.link),
    ...tokens("color-review-", palette.review),
    "color-comment-border": palette.border.commentBorderColor,
    "color-arbital-green": palette.arbital.arbitalGreen,
    "color-editor-focus-ring": palette.lexicalEditor.focusRing,
    "color-editor-modal-overlay": palette.lexicalEditor.modalOverlay,
    ...tokens("color-research-", palette.research),
    ...tokens("color-map-", pick(palette, "event", "group", "individual")),
    ...mapKeys(palette.grey, (_, shade) => `color-grey-${shade}`),
    "color-grey-alpha": palette.greyAlpha(1),
    "color-inverse-grey-alpha": palette.inverseGreyAlpha(1),
    ...tokens("shadow-", palette.boxShadow),
    ...tokens("font-", palette.fontStacks),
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
    "--lw-item-separator": theme.palette.border.itemSeparatorBottom,
    "--lw-content-numerals": theme.isAF ? "lining-nums" : "normal",
    "--lw-comment-bold-weight": theme.isAF ? "bolder" : "600",
    "--lw-display-weight": theme.isAF ? "500" : "400",
  };
}

const getTypographyUtilityName = (key: string) => `type-${camelToKebab(key.replace(/Style$/, ""))}`;

function styleToCssDeclarations(style: Record<string, string|number>): string {
  const isUnitless = (property: string) => property === "fontWeight" || property === "lineHeight";
  return Object.entries(style)
    .map(([property, value]) => [camelToKebab(property), typeof value === "number" && !isUnitless(property) ? `${value}px` : value])
    .map(([property, value]) => `${property}: ${value};`)
    .join(" ");
}

/**
 * Shared classes for the text styles in `theme.typography`: `type-body2` for
 * `body2`, `type-comment` for `commentStyle`, and so on. Anything set in a
 * component's JSS, or by a utility for a single property (`text-dim`), takes
 * precedence over them.
 */
function getTypographyUtilities(): string[] {
  return Object.entries(defaultTypography).map(([key, style]) =>
    `@utility ${getTypographyUtilityName(key)} { ${styleToCssDeclarations(style)} }`
  );
}

// The fonts of the research workspace. The variables are only set inside of its
// layout (app/research/layout.tsx), which loads the Geist fonts.
const researchSans = 'var(--font-geist-sans, "freight-sans-pro"), GreekFallback, Calibri, "Gill Sans", "Gill Sans MT", "Helvetica Neue", Helvetica, Arial, sans-serif';
const researchMono = 'var(--font-geist-mono, "source-code-pro"), ui-monospace, "SF Mono", "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace';

function getStaticTokens(theme: ThemeType): Record<string, string> {
  return {
    // Tailwind's default scales are in rem, but <html> has a font size of 13px
    // here (and an unknown one in email clients), so everything is in px.
    "spacing": "4px",
    "breakpoint-sm": `${breakpoints.values.sm}px`,
    "breakpoint-md": `${breakpoints.values.md}px`,
    "breakpoint-lg": `${breakpoints.values.lg}px`,
    "breakpoint-xl": `${breakpoints.values.xl}px`,
    // Where the navigation at the left of the page goes from icons only to its full width
    "breakpoint-full-nav": "1424px",
    // The width of a post's text (`max-w-post-column`), of the column that it's
    // centered in (`max-w-column`), and of the column that lists and most other
    // pages have (`max-w-section`, see SingleColumnSection)
    "container-post-column": `${CENTRAL_COLUMN_WIDTH}px`,
    "container-column": `${MAX_COLUMN_WIDTH}px`,
    "container-section": "765px",
    "container-llm-chat-sidebar": "500px",
    // The size of `type-body2`, for text that keeps the font it inherits
    "text-body2": `${defaultTypography.body2.fontSize}px`,
    "text-body2--line-height": defaultTypography.body2.lineHeight,
    "font-research-sans": researchSans,
    "font-research-mono": researchMono,
    "font-weight-normal": "400",
    "font-weight-medium": "500",
    "font-weight-semibold": "600",
    "font-weight-bold": "700",
    "radius-sm": "3px",
    // Tailwind's own values for these are custom curves, rather than the CSS
    // keywords of the same names
    "ease-in": "ease-in",
    "ease-out": "ease-out",
    "ease-in-out": "ease-in-out",
    // Material Design's standard curve, which Material-UI uses for its transitions
    "ease-standard": "cubic-bezier(0.4, 0, 0.2, 1)",
    ...tokens("color-debate-participant-", theme.palette.text.debateComment),
    // Material-UI's shadows. For our own styles, prefer the ones from the palette.
    ...tokens("shadow-elevation-", theme.shadows),
    ...tokens("z-index-", mapValues(theme.zIndexes, String)),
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
    ...getTypographyUtilities(),
    "@utility border-b-item-separator { border-bottom: var(--lw-item-separator); }",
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
