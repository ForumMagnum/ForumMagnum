import transitions from '@/lib/vendor/@material-ui/core/src/styles/transitions';
import { defaultComponentPalette } from './defaultPalette';
import { defaultZIndexes } from "./zIndexes";
import type { ThemeOptions } from './themeNames';
import type { ForumTypeString } from '@/lib/instanceSettings';

export const defaultBorderRadius = () => ({
  default: 0,
  small: 3,
  quickTakesEntry: 3,
});

/**
 * Text styles. Most of these are also available as shared classes, like
 * `type-body2` for `body2` (see `getTypographyUtilities`), which is how
 * components should use them. In JSS, they're for styling elements that we can't
 * put a class on, like the contents of posts.
 *
 * These are the same for every theme. What varies between themes is in CSS
 * variables, which `getThemeVariables` defines.
 */
export const defaultTypography = (palette: ThemePalette) => ({
  fontFamily: palette.fonts.sansSerifStack,
  cloudinaryFont: {
    stack: "'Merriweather', serif",
    url: "https://fonts.googleapis.com/css?family=Merriweather",
  },
  postStyle: {
    fontFamily: palette.fonts.serifStack,
    fontVariantNumeric: "var(--lw-content-numerals)",
  },
  // The site's default font. This is on <body>, so it's only needed on elements
  // that wouldn't inherit it: ones inside something with a different font, and
  // form controls like <button> and <input>.
  commentStyle: {
    fontFamily: palette.fonts.sansSerifStack,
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
    fontFamily: palette.fonts.sansSerifStack,
    color: "var(--lw-text-color-primary)",
  },
  body2: {
    fontWeight: 400,
    fontSize: 15.08,
    lineHeight: "19.8px",
    fontFamily: palette.fonts.sansSerifStack,
    color: "var(--lw-text-color-primary)",
  },
  headline: {
    fontSize: "1.5rem",
    fontWeight: 400,
    fontFamily: palette.fonts.serifStack,
    lineHeight: `1.35417em`,
    color: "var(--lw-text-color-primary)",
  },
  postsItemTitle: {
    fontSize: 16.9
  },
  chapterTitle: {
    fontFamily: palette.fonts.serifStack,
    fontSize: "1.2em",
    textTransform: "uppercase",
    color: "var(--lw-color-grey-600)"
  },
  largeChapterTitle: {
    fontFamily: palette.fonts.serifStack,
    fontSize: 18.2,
    margin: "1.5em 0 .5em 0",
    color: "var(--lw-color-grey-800)"
  },
  smallText: {
    fontFamily: palette.fonts.sansSerifStack,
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
    fontFamily: palette.fonts.sansSerifStack,
    lineHeight: `1.20588em`,
  },
  display2: {
    color: "var(--lw-color-grey-800)",
    fontSize: 36.4,
    marginTop: '1em',
    fontWeight: "var(--lw-display-weight)",
    fontFamily: palette.fonts.sansSerifStack,
    lineHeight: `1.13333em`,
    marginLeft: '-.02em',
  },
  display3: {
    color: "var(--lw-color-grey-800)",
    marginTop: '1.2em',
    fontSize: 39,
    fontWeight: "var(--lw-display-weight)",
    fontFamily: palette.fonts.sansSerifStack,
    letterSpacing: '-.02em',
    lineHeight: `1.30357em`,
    marginLeft: '-.02em',
  },
  display4: {
    color: "var(--lw-color-grey-800)",
    fontSize: "7rem",
    fontWeight: 300,
    fontFamily: palette.fonts.sansSerifStack,
    letterSpacing: '-.04em',
    lineHeight: `1.14286em`,
    marginLeft: '-.04em',
  },
  title: {
    fontSize: 18,
    fontWeight: 500,
    marginBottom: 3,
    fontFamily: palette.fonts.headerStack,
    lineHeight: `1.16667em`,
    color: "var(--lw-text-color-primary)",
  },
  uiSecondary: {
    fontFamily: palette.fonts.serifStack,
  },
  caption: {
    // captions should be relative to their surrounding content, so they are unopinionated about fontFamily and use ems instead of rems
    fontSize: '.85em',
    fontFamily: "unset",
    fontWeight: 400,
    lineHeight: `1.375em`,
    color: "var(--lw-text-color-secondary)",
  },
  button: {
    fontSize: "0.875rem",
    textTransform: 'uppercase',
    fontWeight: 500,
    fontFamily: palette.fonts.sansSerifStack,
    color: "var(--lw-text-color-primary)",
  },
  blockquote: {
    fontWeight: 400,
    paddingTop: 16,
    paddingRight: 0,
    paddingBottom: 16,
    paddingLeft: 16,
    borderLeft: "solid 3px var(--lw-color-grey-300)",
    margin: 0,
  },
  commentBlockquote: {
    fontWeight: 400,
    paddingTop: 8,
    paddingRight: 0,
    paddingBottom: 8,
    paddingLeft: 16,
    borderLeft: "solid 3px var(--lw-color-grey-300)",
    margin: 0,
    marginLeft: 12,
  },
  codeblock: {
    backgroundColor: "var(--lw-color-grey-100)",
    borderRadius: "5px",
    border: "solid 1px var(--lw-color-grey-300)",
    padding: 13,
    whiteSpace: 'pre-wrap',
    margin: "1em 0",
  },
  code: {
    fontFamily: palette.fonts.monoStack,
    fontSize: ".7em",
    fontWeight: 400,
    backgroundColor: "var(--lw-color-grey-100)",
    borderRadius: 2,
    paddingTop: 3,
    paddingBottom: 3,
    lineHeight: 1.42
  },
  li: {
    marginBottom: '6.5px',
  },
  commentHeader: {
    fontFamily: palette.fonts.sansSerifStack,
    fontSize: 19.5,
    marginTop: '.5em',
    fontWeight:500,
  },
  subheading: {
    fontSize: 15,
    color: "var(--lw-color-grey-600)",
    fontWeight: 400,
    fontFamily: palette.fonts.serifStack,
    lineHeight: `1.5em`,
  },
  headerStyle: {
    fontFamily: palette.fonts.headerStack,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: "6.5px"
  },
  smallCaps: {
    fontVariantCaps: "small-caps",
  },
  pxToRem: (px: number) => `${px * .0625}rem`
});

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
    borderRadius: defaultBorderRadius(),
    typography: defaultTypography(palette),
    zIndexes: {
      ...defaultZIndexes
    },
    shadows: [
      // All from material-UI
      "none",
      `0px 1px 3px 0px ${palette.boxShadowColor(0.2)},0px 1px 1px 0px ${palette.boxShadowColor(0.14)},0px 2px 1px -1px ${palette.boxShadowColor(0.12)}`,
      `0px 1px 5px 0px ${palette.boxShadowColor(0.2)},0px 2px 2px 0px ${palette.boxShadowColor(0.14)},0px 3px 1px -2px ${palette.boxShadowColor(0.12)}`,
      `0px 1px 8px 0px ${palette.boxShadowColor(0.2)},0px 3px 4px 0px ${palette.boxShadowColor(0.14)},0px 3px 3px -2px ${palette.boxShadowColor(0.12)}`,
      `0px 2px 4px -1px ${palette.boxShadowColor(0.2)},0px 4px 5px 0px ${palette.boxShadowColor(0.14)},0px 1px 10px 0px ${palette.boxShadowColor(0.12)}`,
      `0px 3px 5px -1px ${palette.boxShadowColor(0.2)},0px 5px 8px 0px ${palette.boxShadowColor(0.14)},0px 1px 14px 0px ${palette.boxShadowColor(0.12)}`,
      `0px 3px 5px -1px ${palette.boxShadowColor(0.2)},0px 6px 10px 0px ${palette.boxShadowColor(0.14)},0px 1px 18px 0px ${palette.boxShadowColor(0.12)}`,
      `0px 4px 5px -2px ${palette.boxShadowColor(0.2)},0px 7px 10px 1px ${palette.boxShadowColor(0.14)},0px 2px 16px 1px ${palette.boxShadowColor(0.12)}`,
      `0px 5px 5px -3px ${palette.boxShadowColor(0.2)},0px 8px 10px 1px ${palette.boxShadowColor(0.14)},0px 3px 14px 2px ${palette.boxShadowColor(0.12)}`,
      `0px 5px 6px -3px ${palette.boxShadowColor(0.2)},0px 9px 12px 1px ${palette.boxShadowColor(0.14)},0px 3px 16px 2px ${palette.boxShadowColor(0.12)}`,
      `0px 6px 6px -3px ${palette.boxShadowColor(0.2)},0px 10px 14px 1px ${palette.boxShadowColor(0.14)},0px 4px 18px 3px ${palette.boxShadowColor(0.12)}`,
      `0px 6px 7px -4px ${palette.boxShadowColor(0.2)},0px 11px 15px 1px ${palette.boxShadowColor(0.14)},0px 4px 20px 3px ${palette.boxShadowColor(0.12)}`,
      `0px 7px 8px -4px ${palette.boxShadowColor(0.2)},0px 12px 17px 2px ${palette.boxShadowColor(0.14)},0px 5px 22px 4px ${palette.boxShadowColor(0.12)}`,
      `0px 7px 8px -4px ${palette.boxShadowColor(0.2)},0px 13px 19px 2px ${palette.boxShadowColor(0.14)},0px 5px 24px 4px ${palette.boxShadowColor(0.12)}`,
      `0px 7px 9px -4px ${palette.boxShadowColor(0.2)},0px 14px 21px 2px ${palette.boxShadowColor(0.14)},0px 5px 26px 4px ${palette.boxShadowColor(0.12)}`,
      `0px 8px 9px -5px ${palette.boxShadowColor(0.2)},0px 15px 22px 2px ${palette.boxShadowColor(0.14)},0px 6px 28px 5px ${palette.boxShadowColor(0.12)}`,
      `0px 8px 10px -5px ${palette.boxShadowColor(0.2)},0px 16px 24px 2px ${palette.boxShadowColor(0.14)},0px 6px 30px 5px ${palette.boxShadowColor(0.12)}`,
      `0px 8px 11px -5px ${palette.boxShadowColor(0.2)},0px 17px 26px 2px ${palette.boxShadowColor(0.14)},0px 6px 32px 5px ${palette.boxShadowColor(0.12)}`,
      `0px 9px 11px -5px ${palette.boxShadowColor(0.2)},0px 18px 28px 2px ${palette.boxShadowColor(0.14)},0px 7px 34px 6px ${palette.boxShadowColor(0.12)}`,
      `0px 9px 12px -6px ${palette.boxShadowColor(0.2)},0px 19px 29px 2px ${palette.boxShadowColor(0.14)},0px 7px 36px 6px ${palette.boxShadowColor(0.12)}`,
      `0px 10px 13px -6px ${palette.boxShadowColor(0.2)},0px 20px 31px 3px ${palette.boxShadowColor(0.14)},0px 8px 38px 7px ${palette.boxShadowColor(0.12)}`,
      `0px 10px 13px -6px ${palette.boxShadowColor(0.2)},0px 21px 33px 3px ${palette.boxShadowColor(0.14)},0px 8px 40px 7px ${palette.boxShadowColor(0.12)}`,
      `0px 10px 14px -6px ${palette.boxShadowColor(0.2)},0px 22px 35px 3px ${palette.boxShadowColor(0.14)},0px 8px 42px 7px ${palette.boxShadowColor(0.12)}`,
      `0px 11px 14px -7px ${palette.boxShadowColor(0.2)},0px 23px 36px 3px ${palette.boxShadowColor(0.14)},0px 9px 44px 8px ${palette.boxShadowColor(0.12)}`,
      `0px 11px 15px -7px ${palette.boxShadowColor(0.2)},0px 24px 38px 3px ${palette.boxShadowColor(0.14)},0px 9px 46px 8px ${palette.boxShadowColor(0.12)}`,
    ],
    transitions: transitions,
  };
};
