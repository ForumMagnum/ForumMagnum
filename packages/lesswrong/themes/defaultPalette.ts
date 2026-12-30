//
// All About the Themes, the Theme Palette and Colors
// ==================================================
// A theme is determined by two things: the user theme and the site. The user
// theme is a user-configurable preference for light mode or dark mode. The
// site is LessWrong or the Alignment Forum. Both are arguments to `buildTheme`
// (in `createThemeDefaults.ts`), and the differences between them are written
// inline where they apply, as conditionals on `dark` and `isAF`.
//
// Helper color functions are defined in `colorUtil.ts`.
//
// When to Use the Palette
// =======================
// When writing styles for UI components, use palette colors for colors that are
// shared between components, or which are likely to be customized as part of the
// theme, eg like this:
//
//   const styles = (theme: ThemeType) => ({
//     normalText: {
//       color: theme.palette.text.normal,
//     },
//     notice: {
//       border: theme.palette.border.normal,
//       background: theme.palette.panelBackground.default,
//     },
//   });
//
// Not like this:
//
//   const styles = (theme: ThemeType) => ({
//     normalText: {
//       color: "rgba(0,0,0,.87)", // Bad: Will be black-on-black in dark mode
//     },
//     notice: {
//       border: "rgba(0,0,0,.1)", // Bad: Border will be black-on-black
//       background: "#fff", // Bad: Text will be white-on-white
//     },
//   });
//
// There is a unit test which looks for colors that seem like they will fail to
// adjust for dark mode. If your styles have a color in them, you can support
// dark mode (and make this unit test pass) in a number of ways:
//   * Use a color from the palette
//   * Write the color using the CSS `light-dark` function, eg `light-dark(#333,#aaa)`.
//   * Add `allowNonThemeColors: true` to the style declaration
//   * Wrap the attribute value in `safeForDarkMode()`
// Prefer `allowNonThemeColors: true` option for components that are
// always-light or always-dark rather than inverting themselves. Use the
// `safeForDarkMode` wrapper for colors that work on both light and dark
// backgrounds because they're medium-darkness.
//
// Text Color and Alpha Versus Shade
// =================================
// When you've got dark text on a white background, there are two ways to adjust
// its contrast: either choose a shade of grey, or make it black and choose an
// opacity (aka alpha). In general, opacity is the better option, because it
// maintains the ~same contrast ratio if you put you put the same text color
// on a colored background. The same applies for dark-mode themes, where it's
// better to use white-and-transparent rather than grey.
//
// Don't overuse pure-black or pure-white text colors. Think of these as
// bolded colors, not as defaults.
//
// Text should have a minimum contrast ratio of 4.5:1 ("AA") and ideally 7:1
// ("AAA"). You can check the contrast ratio of your text in the Chrome
// development tools. In the Elements tab, find the `color` attribute on an
// element with text, click on the swatch next to it, and the contrast ratio
// should be on the color-picker dialog that appears.
//
// Notational Conventions
// ======================
// CSS has a number of different ways to specify colors. For the sake of
// consistency, we only use a subset of them.
//
// Do Use:
//   Three or six hex digits: #rrggbb
//   RGBA 0-255 with alpha 0-1: "rgba(r,g,b,a)",
// Avoid:
//   CSS named color strings other than "white", "black", and "transparent"
//   HSL, HSLA, HWB, Lab, and LCH color specifiers, eg "hsl(60 100% 50%)"
//   Functional notation without commas, eg "rgba(0 0 0 / 10%)"
//   RGB percentages, eg "rgba(50%,25%,25%,1)"
//   Omitted alpha: eg "rgb(0,0,100)"
//   Importing color constants from @/lib/vendor/@material-ui/core/src/colors or other libraries
//
//

import { grey, greyAlpha, inverseGreyAlpha, boxShadowColor, greyBorder, invertIfDarkModePreservingHue } from "./colorUtil";

const sansSerifStack = [
  'GreekFallback', // Ensures that greek letters render consistently
  'Calibri',
  'gill-sans-nova',
  '"Gill Sans"',
  '"Gill Sans MT"',
  "Myriad Pro",
  'Myriad',
  '"Liberation Sans"',
  '"Nimbus Sans L"',
  'Tahoma',
  'Geneva',
  '"Helvetica Neue"',
  'Helvetica',
  'Arial',
  'sans-serif'
].join(',')

const afSansSerifStack = [
  'GreekFallback', // Ensures that greek letters render consistently
  '"freight-sans-pro"',
  'Frutiger',
  '"Frutiger Linotype"',
  'Univers',
  'Calibri',
  '"Gill Sans"',
  '"Gill Sans MT"',
  "Myriad Pro",
  'Myriad',
  '"Liberation Sans"',
  '"Nimbus Sans L"',
  'Tahoma',
  'Geneva',
  '"Helvetica Neue"',
  'Helvetica',
  'Arial',
  'sans-serif'
].join(',')

const serifStackBody = [
  'warnock-pro',
  'Palatino',
  '"Palatino Linotype"',
  '"Palatino LT STD"',
  '"Book Antiqua"',
  'Georgia',
  'serif'
]

const serifStack = serifStackBody.join(',')
const headerStack = ["ETBookRoman", ...serifStackBody].join(',')

const monoStack = [
  '"Liberation Mono"',
  'Menlo',
  'Courier',
  'monospace'
].join(',')

export const defaultComponentPalette = (dark: boolean, isAF: boolean) => ({
  grey,
  greyAlpha,
  inverseGreyAlpha,
  boxShadowColor,
  greyBorder,
  // The site's fonts. Styles should use the CSS variables that getThemeVariables
  // defines from these (`var(--lw-font-sans)`, `--lw-font-serif`,
  // `--lw-font-header` and `--lw-font-mono`). The lists themselves are for places
  // that the page's CSS variables don't reach, like the inside of an iframe.
  fontStacks: {
    sans: isAF ? afSansSerifStack : sansSerifStack,
    serif: isAF ? afSansSerifStack : serifStack,
    header: isAF ? afSansSerifStack : headerStack,
    mono: monoStack,
  },
  text: {
    primary: greyAlpha(.87),
    secondary: greyAlpha(.54),
    normal: greyAlpha(.87),
    maxIntensity: greyAlpha(1.0),
    disabled: "light-dark(rgba(0,0,0,0.38),rgba(255,255,255,0.5))",
    slightlyIntense: greyAlpha(.92),
    slightlyIntense2: greyAlpha(.9),
    slightlyDim: greyAlpha(.8),
    slightlyDim2: greyAlpha(.7),
    dim: greyAlpha(.5),
    dim40: greyAlpha(.4),
    dim45: greyAlpha(.45),
    dim55: greyAlpha(.55),
    dim60: greyAlpha(.6),
    charsAdded: invertIfDarkModePreservingHue("#008800"),
    charsRemoved: invertIfDarkModePreservingHue("#880000"),
    invertedBackgroundText: inverseGreyAlpha(1),
    primaryAlert: "light-dark(#69886e,#b2c5b5)",
    error: "#9b5e5e",
    error2: "#E04E4B",
    warning: "light-dark(#832013,#FFF7E6)",
    amber: "light-dark(#8a5a00,#e0a526)",
    alwaysWhite: "#fff",
    alwaysBlack: "#000",
    alwaysLightGrey: "#e0e0e0",
    debateComment: {
      [1]: '#1192e8',
      [2]: '#198038',
      [3]: '#b28600',
      [4]: '#9f1853',
      [5]: '#a56eff',
      [6]: '#6C7BFF',
    },
    jargonTerm: "#a8742a",
  },
  link: {
    color: isAF ? "light-dark(#3f51b5,#7581d1)" : "light-dark(#327E09,#788e6a)",
    visited: isAF ? "light-dark(#8c4298,#798754)" : "#798754",
  },
  border: {
    normal: greyBorder("1px", .2),
    itemSeparatorBottom: dark ? greyBorder("1px", .2) : greyBorder("2px", .05),
    slightlyFaint: greyBorder("1px", .15),
    slightlyIntense3: greyBorder("1px", .4),
    intense: greyBorder("2px", .5),
    faint: greyBorder("1px", .1),
    extraFaint: greyBorder("1px", .08),
    grey200: `1px solid ${grey[200]}`,
    grey300: `1px solid ${grey[300]}`,
    grey400: `1px solid ${grey[400]}`,
    grey800: `1px solid ${grey[800]}`,
    maxIntensity: greyBorder("1px", 1.0),
    commentBorder: "1px solid light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))",
    answerBorder: "2px solid light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))",
  },
  background: {
    default: isAF ? (dark ? grey[100] : grey[60]) : "light-dark(#f8f4ee,#262626)",
    paper: grey[0], //Used by MUI
    pageActiveAreaBackground: grey[0],
    profilePageBackground: "light-dark(#fcfbf8,#262626)",
    hover: '#f0ebe6',
    translucentBackground: "light-dark(rgba(255,255,255,.5),rgba(0,0,0,.5))",
    diffInserted: "light-dark(#d4ead4,#205120)",
    diffDeleted: "light-dark(#f0d3d3,#b92424)",
    primaryTranslucent: "light-dark(rgba(95,155,101,0.1),rgba(99,141,103,0.3))",
    warningTranslucent: "light-dark(rgba(255,152,0,0.1),rgba(255,173,8,0.3))",
    // this is used to address a specific iOS Safari-related issue with linear-gradient:
    // https://stackoverflow.com/questions/70446857/safari-linear-gradient
    transparent: inverseGreyAlpha(0),
  },
  panelBackground: {
    default: grey[0],
    translucent: "light-dark(rgba(255,255,255,.87),rgba(0,0,0,.87))",
    translucent2: "light-dark(rgba(255,255,255,.8),rgba(0,0,0,.8))",
    translucent3: "light-dark(rgba(255,255,255,.75),rgba(0,0,0,.75))",
    translucent4: "light-dark(rgba(255,255,255,.5),rgba(0,0,0,.6))",
    hoverHighlightGrey: greyAlpha(.1),
    postsItemHover: grey[50],
    darken02: greyAlpha(.02),
    darken03: greyAlpha(.03),
    darken04: greyAlpha(.04),
    darken05: greyAlpha(.05),
    darken08: greyAlpha(.08),
    darken10: greyAlpha(.1),
    darken15: greyAlpha(.15),
    darken20: greyAlpha(.2),
    darken40: greyAlpha(.4),
    commentNodeEven: dark ? grey[50] : grey[120],
    commentNodeOdd: grey[25],
    commentNodeRoot: grey[0],
    commentModeratorHat: "light-dark(#ecf2ed,#202719)",
    commentHighlightAnimation: grey[300],
    metaculusBackground: "#2c3947",
    spoilerBlock: "light-dark(#000,#1b1b1b)",
    revealedSpoilerBlock: greyAlpha(.12),
    recentDiscussionThread: "light-dark(#fdfdfd,rgba(0,0,0,0.4))",
    tooltipBackground: "rgba(75,75,75,.94)",
    tooltipBackground2: "#373737",
    loginInput: "#efefef",
    loginInputHovered: "#e4e4e4",
    sunshineFlaggedUser: "rgba(150,0,0,.05)",
    reviewGold: 'lch(68 34.48 85.39 / 76%)',
    placeholderGradient: 'linear-gradient(90deg, #EEE 33%, #E6E6E6 50%, #EEE 66%)',
    // Banner ad compatibility - backgrounds (set to non-affecting defaults for light mode)
    bannerAdTranslucent: dark ? "rgba(0,0,0,0.2)" : grey[0], // Use default background for light mode
    bannerAdTranslucentHeavy: dark ? "rgba(0,0,0,0.3)" : grey[0],
    bannerAdTranslucentMedium: dark ? "rgba(0,0,0,0.4)" : grey[0],
    bannerAdTranslucentDeep: dark ? "rgba(0,0,0,0.5)" : grey[0],
    bannerAdTranslucentStrong: dark ? "rgba(0,0,0,0.6)" : grey[0],
  },
  boxShadow: {
    default: `0 1px 5px ${boxShadowColor(.025)}`,
    moreFocused: `0 1px 3px ${boxShadowColor(.1)}`,
    collectionsCardHover: `0 0 3px ${boxShadowColor(.1)}`,
    lwCard: `0 0 10px ${boxShadowColor(.2)}`,
    eaCard: `0 4px 8px ${boxShadowColor(0.12)}`,
    lwTagHoverOver: `0 1px 3px 0 ${boxShadowColor(0.2)},0 1px 1px 0 ${boxShadowColor(0.14)},0 2px 1px -1px ${boxShadowColor(0.12)}`,
  },
  buttons: {
    alwaysPrimary: "#5f9b65",
    imageUpload: {
      background: greyAlpha(.5),
      hoverBackground: greyAlpha(.35),
    },
    bookCheckoutButton: "#53a55a",
    shareWithClaude: "rgba(217,119,87)",
    shareWithClaudeHover: "rgba(179,88,61)",
  },
  intercom: {
    buttonBackground: "light-dark(#f5f5f5,#424242) !important",
  },
  tab: {
    inactive: {
      text: dark ? grey[600] : grey[500],
      hover: {
        text: grey[700]
      },
      // Banner ad compatibility - non-affecting defaults for light mode
      bannerAdBackground: dark ? "rgba(0,0,0,0.3)" : 'transparent',
    },
    active: {
      background: "rgba(127, 175, 131, 1)",
      hover: {
        background: "rgba(127, 175, 131, 0.7)",
      },
    },
  },
  // Banner ad compatibility - CSS filters (non-affecting defaults for light mode)
  filters: {
    bannerAdBlur: dark ? 'blur(10px)' : 'none',
    bannerAdBlurMedium: dark ? 'blur(4px)' : 'none',
    bannerAdBlurHeavy: dark ? 'blur(8px)' : 'none',
  },
  review: {
    winner: "rgba(179, 136, 79, 1)",
  },
  header: {
    text: isAF ? (dark ? "#ffffff" : "rgba(0,0,0,0.87)") : greyAlpha(.87),
  },
  lexicalEditor: {
    // Modal overlay - specific dark grey, not pure black
    modalOverlay: "light-dark(rgba(40, 40, 40, 0.6),rgba(0, 0, 0, 0.7))",
    // Blue focus ring for selections
    focusRing: "light-dark(rgb(60, 132, 244),rgb(100, 160, 255))",
    codeHighlight: {
      tokenComment: "light-dark(slategray, #8b949e)",
      tokenDeleted: "linear-gradient(to right, #ffcecb 50%, #ffebe9 50%) fill 0/0/0 100vw",
      tokenInserted: "linear-gradient(to right, #aceebb 50%, #dafbe1 50%) fill 0/0/0 100vw",
      tokenUnchanged: "linear-gradient(to right, #ddd 50%, #f0f2f5 50%) fill 0/0/0 100vw",
      tokenPunctuation: "light-dark(#999, #8b949e)",
      tokenProperty: "light-dark(#905, #ff7b72)",
      tokenSelector: "light-dark(#690, #7ee787)",
      tokenOperator: "light-dark(#9a6e3a, #d2a8ff)",
      tokenAttr: "light-dark(#07a, #79c0ff)",
      tokenVariable: "light-dark(#e90, #ffa657)",
      tokenFunction: "light-dark(#dd4a68, #d2a8ff)",
      // CSS Custom Highlights API colors for ::highlight() rules.
      // ::highlight() only supports color/background-color, so diff
      // tokens use background-color instead of border-image here.
      hlDeletedBg: "light-dark(#ffcecb, #3d1214)",
      hlInsertedBg: "light-dark(#aceebb, #1a3524)",
    },
  },
  blockquoteHighlight: {
    commentHovered: "light-dark(#dbf0e1,#114411)",
  },
  namesAttachedReactions: {
    selectedAnti: "rgb(255, 189, 189, .23)",
  },
  // Markers on the community map
  event: 'rgba(67,151,71,.65)',
  group: 'rgba(24,68,155,.65)',
  individual: 'rgba(90,90,90,.65)',
  primary: {
    main: isAF ? (dark ? "#7581d1" : "#3f51b5") : "#5f9b65",
    dark: isAF ? (dark ? "#7986cb" : "#303f9f") : "#426c46",
    light: isAF ? (dark ? "#5968c9" : "#7986cb") : "#7faf83",
    contrastText: grey[0],
  },
  secondary: {
    main: isAF ? "#3f51b5" : "#5f9b65",
    dark: isAF ? "#303f9f" : "#426c46",
    light: isAF ? "#7986cb" : "#7faf83",
    contrastText: grey[0],
  },
  lwTertiary: {
    main: isAF
      ? "light-dark(#607e88, #7799a4)"
      : "light-dark(#69886e, #869f8a)",
    dark: isAF
      ? "light-dark(#607e88, #7799a4)"
      : "light-dark(#21672b, #869f8a)",
  },
  action: {
    active: "light-dark(rgba(0, 0, 0, 0.54),#fff)",
    hoverOpacity: dark ? 0.1 : 0.08,
    disabled: dark ? greyAlpha(0.3) : 'rgba(0, 0, 0, 0.26)',
  },
  error: {
    main: "#bf360c",
    dark: "#852508",
    light: "#cb5e3c",
    contrastText: grey[0],
  },
  warning: {
    main: "#ff9800",
  },
  arbital: {
    arbitalGreen: 'light-dark(#004d40,#02796b)',
  },
  // The research workspace's warm greys and paper-like backgrounds
  research: {
    warm: "light-dark(rgb(68,52,36),rgb(246,238,226))",
    green: "#5f9b65",
    canvas: "light-dark(#FAF6EE,#23201A)",
    chatSurface: "light-dark(#FDFBF7,#2A2722)",
    inputBackground: "light-dark(#FFFFFF,#302D27)",
  },
  ultraFeed: {
    dim: dark ? grey[400] : grey[600],
    readBackground: dark ? grey[200] : (isAF ? grey[300] : '#ffffffb3'),
    readBackgroundMobile: grey[100],
    readOpacity: {
      root: dark ? 1 : 0.7,
      rootMobile: dark ? 0.9 : 0.7,
      content: dark ? 0.9 : 0.8,
      contentMobile: dark ? 1 : 0.7,
    },
  }
});
