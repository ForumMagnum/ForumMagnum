import transitions from '@/lib/vendor/@material-ui/core/src/styles/transitions';
import { defaultComponentPalette } from './defaultPalette';
import { defaultZIndexes } from "./zIndexes";
import type { ThemeOptions } from './themeNames';
import type { ForumTypeString } from '@/lib/instanceSettings';

/**
 * Text styles. Most of these are also available as shared classes, like
 * `type-body2` for `body2` (see `getTypographyUtilities`), which is how
 * components should use them. In JSS, they're for styling elements that we can't
 * put a class on, like the contents of posts.
 *
 * These are the same for every theme. What varies between themes is in CSS
 * variables, which `getThemeVariables` defines.
 */
export const defaultTypography = {
  postStyle: {
    fontFamily: "var(--lw-font-serif)",
    fontVariantNumeric: "var(--lw-content-numerals)",
  },
  // The site's default font. This is on <body>, so it's only needed on elements
  // that wouldn't inherit it: ones inside something with a different font, and
  // form controls like <button> and <input>.
  commentStyle: {
    fontFamily: "var(--lw-font-sans)",
    fontVariantNumeric: "var(--lw-content-numerals)",
    '--lw-bold-weight': "var(--lw-comment-bold-weight)",
  },
  // AF's font has old-style numerals unless asked for lining ones, and which it
  // uses varies by component. This is for text that inherits its font, and should
  // have the same numerals as commentStyle and postStyle.
  contentNumerals: {
    fontVariantNumeric: "var(--lw-content-numerals)",
  },
  contentNotice: {
    fontStyle: "italic",
    color: "var(--lw-color-grey-600)",
    fontSize:".9em",
    marginBottom: 20,
    wordBreak: "break-word"
  },
  body1: {
    fontSize: 18.2,
    lineHeight: "26px",
    fontWeight: 400,
    fontFamily: "var(--lw-font-sans)",
    color: "var(--lw-text-color-primary)",
  },
  body2: {
    fontWeight: 400,
    fontSize: 15.08,
    lineHeight: "19.8px",
    fontFamily: "var(--lw-font-sans)",
    color: "var(--lw-text-color-primary)",
  },
  headline: {
    fontSize: "1.5rem",
    fontWeight: 400,
    fontFamily: "var(--lw-font-serif)",
    lineHeight: `1.35417em`,
    color: "var(--lw-text-color-primary)",
  },
  postsItemTitle: {
    fontSize: 16.9
  },
  chapterTitle: {
    fontFamily: "var(--lw-font-serif)",
    fontSize: "1.2em",
    textTransform: "uppercase",
    color: "var(--lw-color-grey-600)"
  },
  largeChapterTitle: {
    fontFamily: "var(--lw-font-serif)",
    fontSize: 18.2,
    margin: "1.5em 0 .5em 0",
    color: "var(--lw-color-grey-800)"
  },
  smallText: {
    fontFamily: "var(--lw-font-sans)",
    fontWeight: 400,
    fontSize: 13,
    lineHeight: "18.2px"
  },
  tinyText: {
    fontWeight: 400,
    fontSize: 9.75,
    lineHeight: "18.2px"
  },
  display0: {
    color: "var(--lw-color-grey-700)",
    fontSize: 20.8,
    marginTop: '1em',
    fontWeight: 400,
    lineHeight: "1.20588em",
  },
  display1: {
    color: "var(--lw-color-grey-800)",
    fontSize: 26,
    marginTop: '1em',
    fontWeight: 400,
    fontFamily: "var(--lw-font-sans)",
    lineHeight: `1.20588em`,
  },
  display2: {
    color: "var(--lw-color-grey-800)",
    fontSize: 36.4,
    marginTop: '1em',
    fontWeight: "var(--lw-display-weight)",
    fontFamily: "var(--lw-font-sans)",
    lineHeight: `1.13333em`,
    marginLeft: '-.02em',
  },
  display3: {
    color: "var(--lw-color-grey-800)",
    marginTop: '1.2em',
    fontSize: 39,
    fontWeight: "var(--lw-display-weight)",
    fontFamily: "var(--lw-font-sans)",
    letterSpacing: '-.02em',
    lineHeight: `1.30357em`,
    marginLeft: '-.02em',
  },
  display4: {
    color: "var(--lw-color-grey-800)",
    fontSize: "7rem",
    fontWeight: 300,
    fontFamily: "var(--lw-font-sans)",
    letterSpacing: '-.04em',
    lineHeight: `1.14286em`,
    marginLeft: '-.04em',
  },
  title: {
    fontSize: 18,
    fontWeight: 500,
    marginBottom: 3,
    fontFamily: "var(--lw-font-header)",
    lineHeight: `1.16667em`,
    color: "var(--lw-text-color-primary)",
  },
  code: {
    fontFamily: "var(--lw-font-mono)",
    fontSize: ".7em",
    fontWeight: 400,
    backgroundColor: "var(--lw-color-grey-100)",
    borderRadius: 2,
    paddingTop: 3,
    paddingBottom: 3,
    lineHeight: 1.42
  },
  subheading: {
    fontSize: 15,
    color: "var(--lw-color-grey-600)",
    fontWeight: 400,
    fontFamily: "var(--lw-font-serif)",
    lineHeight: `1.5em`,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: "6.5px"
  },
  smallCaps: {
    fontVariantCaps: "small-caps",
  },
};

export const buildTheme = (forumType: ForumTypeString, themeOptions: ThemeOptions): ThemeType => {
  const dark = themeOptions.name === "dark";
  const isAF = forumType === 'AlignmentForum';
  const palette = defaultComponentPalette(dark, isAF);

  return {
    forumType,
    themeOptions,
    dark,
    isLW: !isAF,
    isAF,
    palette,
    spacing: {
      mainLayoutPaddingTop: 50
    },
    typography: defaultTypography,
    zIndexes: {
      ...defaultZIndexes
    },
    // Material-UI's shadows, by elevation. Only the ones that are used are here.
    shadows: {
      0: "none",
      1: `0px 1px 3px 0px ${palette.boxShadowColor(0.2)},0px 1px 1px 0px ${palette.boxShadowColor(0.14)},0px 2px 1px -1px ${palette.boxShadowColor(0.12)}`,
      2: `0px 1px 5px 0px ${palette.boxShadowColor(0.2)},0px 2px 2px 0px ${palette.boxShadowColor(0.14)},0px 3px 1px -2px ${palette.boxShadowColor(0.12)}`,
      3: `0px 1px 8px 0px ${palette.boxShadowColor(0.2)},0px 3px 4px 0px ${palette.boxShadowColor(0.14)},0px 3px 3px -2px ${palette.boxShadowColor(0.12)}`,
      6: `0px 3px 5px -1px ${palette.boxShadowColor(0.2)},0px 6px 10px 0px ${palette.boxShadowColor(0.14)},0px 1px 18px 0px ${palette.boxShadowColor(0.12)}`,
      8: `0px 5px 5px -3px ${palette.boxShadowColor(0.2)},0px 8px 10px 1px ${palette.boxShadowColor(0.14)},0px 3px 14px 2px ${palette.boxShadowColor(0.12)}`,
      10: `0px 6px 6px -3px ${palette.boxShadowColor(0.2)},0px 10px 14px 1px ${palette.boxShadowColor(0.14)},0px 4px 18px 3px ${palette.boxShadowColor(0.12)}`,
      12: `0px 7px 8px -4px ${palette.boxShadowColor(0.2)},0px 12px 17px 2px ${palette.boxShadowColor(0.14)},0px 5px 22px 4px ${palette.boxShadowColor(0.12)}`,
      16: `0px 8px 10px -5px ${palette.boxShadowColor(0.2)},0px 16px 24px 2px ${palette.boxShadowColor(0.14)},0px 6px 30px 5px ${palette.boxShadowColor(0.12)}`,
      24: `0px 11px 15px -7px ${palette.boxShadowColor(0.2)},0px 24px 38px 3px ${palette.boxShadowColor(0.14)},0px 9px 46px 8px ${palette.boxShadowColor(0.12)}`,
    },
    transitions: transitions,
  };
};
