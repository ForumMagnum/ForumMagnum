import { defineStyles } from "@/components/hooks/useStyles";
import { HEADER_PINNED_PROPERTY } from "@/components/layout/Header";
import { POSTS_BOTTOM_BAR_SHOWN_PROPERTY } from "@/components/posts/PostsBottomBar";
import { RIGHT_COLUMN_WIDTH_WITH_SIDENOTES } from "@/components/posts/PostsPage/constants";
import { getNarrationPlayerMediaQueries, narrationDockHeight, NARRATION_PLAYER_DOCKED_CLASS } from "./narrationPlayerLayout";

export const NARRATION_PLAYER_FLOATING_MARGIN = 12;
/** Post pages have a right-hand margin at least this wide at the widths where the player goes at the top right, which it fits inside */
const FLOATING_WIDTH = RIGHT_COLUMN_WIDTH_WITH_SIDENOTES - (2 * NARRATION_PLAYER_FLOATING_MARGIN);

/** The height of the part of the scrubber that takes clicks, which is taller than the rail drawn inside it */
const SCRUBBER_HEIGHT = 20;
/** The diameter of the scrubber's thumb */
export const NARRATION_SCRUBBER_THUMB_SIZE = 12;
/**
 * Docked, the row of buttons has room for the switch between a recording and
 * generated speech, as well as the rest, on screens that are at least this
 * wide. (In Chrome they come to 393px with the widest of the speeds chosen.)
 */
const DOCKED_ROW_FITS_SOURCE_FROM = 400;

function shadowColor(lightModeAlpha: number, darkModeAlpha: number): string {
  return `light-dark(rgba(0,0,0,${lightModeAlpha}),rgba(0,0,0,${darkModeAlpha}))`;
}

const scrubberTrack = {
  height: SCRUBBER_HEIGHT,
  background: "transparent",
  border: "none",
};

const extrasRow = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
};

/** The button that offers the podcast feeds as it is where there's room for its label: in a row of extras */
const subscribeButtonWithLabel = {
  gap: 5,
  width: "auto",
  height: "auto",
  padding: "4px 10px",
  fontSize: 12,
  fontWeight: 600,
  borderRadius: 999,
};

const subscribeIconWithLabel = {
  width: 14,
  height: 14,
};

export const narrationPlayerStyles = defineStyles("NarrationPlayer", (theme: ThemeType) => {
  const { docked, bottomRight, topRight, floating } = getNarrationPlayerMediaQueries();
  const dockedWithoutRoomForSource = `@media (max-width: ${DOCKED_ROW_FITS_SOURCE_FROM - 0.05}px)`;

  // The scrubber is a range input with the browser's own drawing of it turned
  // off, on top of a rail that's drawn separately. Only its thumb is visible.
  // Chrome and Firefox name the parts differently, and a rule that names both
  // is ignored by each, so each part is styled twice.
  const scrubberThumb = {
    appearance: "none",
    boxSizing: "border-box",
    width: NARRATION_SCRUBBER_THUMB_SIZE,
    height: NARRATION_SCRUBBER_THUMB_SIZE,
    border: "none",
    borderRadius: "50%",
    background: theme.palette.primary.main,
  };

  return {
    "@global": {
      // So that the end of the page can be scrolled clear of the docked player
      [`body.${NARRATION_PLAYER_DOCKED_CLASS}`]: {
        paddingBottom: narrationDockHeight,
      },
    },
    root: {
      fontFamily: theme.palette.fonts.sansSerifStack,
      fontSize: 13,
      color: theme.palette.text.normal,

      // A card, in either of the places where it floats
      [floating]: {
        width: FLOATING_WIDTH,
        background: theme.palette.panelBackground.default,
        border: theme.palette.greyBorder("1px", 0.09),
        borderRadius: 14,
        boxShadow: `0 1px 2px ${shadowColor(0.06, 0.4)}, 0 12px 32px ${shadowColor(0.12, 0.5)}`,
      },

      [bottomRight]: {
        position: "fixed",
        zIndex: theme.zIndexes.narrationPlayer,
        right: NARRATION_PLAYER_FLOATING_MARGIN,
        bottom: NARRATION_PLAYER_FLOATING_MARGIN,
      },

      // LWPostsPageHeader puts the player in a strip down the right-hand edge
      // of the page, which starts under the buttons at the top of the post.
      // The player scrolls with the page from there until it reaches the top
      // of the screen, and stays there for the rest of the page. When the
      // site's header slides back in above it, it moves down to make room,
      // at the same speed, and back up when the header goes.
      [topRight]: {
        position: "sticky",
        top: `calc(var(${HEADER_PINNED_PROPERTY}, 0) * var(--header-height) + ${NARRATION_PLAYER_FLOATING_MARGIN}px)`,
        transition: "top 200ms ease-in-out",
        // The strip lets clicks through to what's under it
        pointerEvents: "auto",
        // So that the settings can go below the controls (see
        // NarrationSettingsPanel), which then stay where they are when the
        // settings open
        display: "flex",
        flexDirection: "column",
      },

      // Docked across the bottom of the screen, as part of the same panel as
      // the bottom bar that post pages have on phones (PostsBottomBar), which
      // it sits on top of: when the bar slides away, the player moves down
      // into its place.
      [docked]: {
        position: "fixed",
        zIndex: theme.zIndexes.narrationPlayer,
        left: 0,
        right: 0,
        bottom: 0,
        background: theme.palette.background.pageActiveAreaBackground,
        boxShadow: `0 -2px 8px ${theme.palette.greyAlpha(0.1)}`,
        transform: `translateY(calc(-1 * var(${POSTS_BOTTOM_BAR_SHOWN_PROPERTY}, 0) * var(--header-height)))`,
        transition: "transform 200ms ease-in-out",
      },
    },
    // The timeline has a row to itself, above the buttons. Floating, the play
    // button is in the middle of the row below, with the speed at one side of
    // it and the settings and close buttons at the other, and what there's no
    // room for in that row is in a third.
    controls: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      columnGap: 6,
      rowGap: 2,
      padding: "8px 12px",
      [floating]: {
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        gridTemplateAreas: `"timeline timeline timeline" "speed transport tools" "extras extras extras"`,
        rowGap: 4,
        padding: "12px 12px 8px",
      },
    },
    transport: {
      display: "flex",
      alignItems: "center",
      gap: 6,
      [floating]: {
        gridArea: "transport",
        gap: 8,
      },
    },
    // The button that offers the podcast feeds, and for a post that someone
    // has been recorded reading, the switch between that recording and
    // generated speech. Floating, they have a row to themselves. Docked,
    // they're in the row of buttons if they fit there.
    extras: {
      [docked]: {
        display: "contents",
      },
      [floating]: {
        ...extrasRow,
        gridArea: "extras",
      },
    },
    extrasWithSource: {
      [dockedWithoutRoomForSource]: {
        ...extrasRow,
        order: 1,
        flexBasis: "100%",
        "& $subscribeButton$iconButton": subscribeButtonWithLabel,
        "& $subscribeButton$iconButton svg": subscribeIconWithLabel,
        "& $subscribeLabel": {
          display: "inline",
        },
      },
    },
    sourceToggle: {
      display: "flex",
      flexShrink: 0,
      padding: 2,
      background: theme.palette.greyAlpha(0.06),
      borderRadius: 999,
    },
    sourceOption: {
      padding: "3px 10px",
      fontFamily: "inherit",
      fontSize: 12,
      fontWeight: 600,
      color: theme.palette.text.dim,
      background: "transparent",
      border: "none",
      borderRadius: 999,
      cursor: "pointer",
      transition: "background 120ms ease-out, color 120ms ease-out",
      "&:hover": {
        color: theme.palette.text.normal,
      },
    },
    sourceOptionChosen: {
      color: theme.palette.text.normal,
      background: theme.palette.panelBackground.default,
      boxShadow: `0 1px 2px ${shadowColor(0.15, 0.5)}`,
    },
    tools: {
      display: "flex",
      alignItems: "center",
      gap: 2,
      [floating]: {
        gridArea: "tools",
        justifySelf: "end",
        "& $iconButton": {
          width: 30,
          height: 30,
        },
      },
    },
    // Floating, the times go under the two ends of the scrubber, rather than beside it
    timeline: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      order: -1,
      flex: "1 1 100%",
      minWidth: 0,
      [floating]: {
        gridArea: "timeline",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gridTemplateAreas: `"scrubber scrubber" "elapsed duration"`,
        gap: 0,
      },
    },
    iconButton: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      width: 32,
      height: 32,
      padding: 0,
      fontFamily: "inherit",
      color: theme.palette.icon.dim,
      background: "transparent",
      border: "none",
      borderRadius: "50%",
      cursor: "pointer",
      transition: "background 120ms ease-out, color 120ms ease-out",
      "&:hover:not(:disabled)": {
        color: theme.palette.text.normal,
        background: theme.palette.greyAlpha(0.07),
      },
      "&:disabled": {
        opacity: 0.4,
        cursor: "default",
      },
      "& svg": {
        width: 20,
        height: 20,
      },
    },
    skipButton: {
      "&$iconButton svg": {
        width: 24,
        height: 24,
      },
    },
    // In the row of buttons, it's only its icon
    subscribeButton: {
      [floating]: {
        "&$iconButton": subscribeButtonWithLabel,
        "&$iconButton svg": subscribeIconWithLabel,
      },
    },
    subscribeLabel: {
      [docked]: {
        display: "none",
      },
    },
    playButton: {
      color: theme.palette.text.alwaysWhite,
      background: theme.palette.primary.main,
      "&:hover:not(:disabled)": {
        color: theme.palette.text.alwaysWhite,
        background: theme.palette.primary.dark,
      },
      // The loading indicator's own white turns dark in dark mode, which the
      // button doesn't
      "& $playButtonSpinner div": {
        backgroundColor: theme.palette.text.alwaysWhite,
      },
      [floating]: {
        "&$iconButton": {
          width: 38,
          height: 38,
        },
        "&$iconButton svg": {
          width: 22,
          height: 22,
        },
      },
    },
    // The circle that the three tips of the play icon's triangle lie on is
    // centred 1.6 units left of the middle of the icon's 24-unit viewBox. This
    // moves it onto the middle of the button, so that the tips are all the same
    // distance from the button's edge.
    playIcon: {
      transform: "translateX(6.67%)",
    },
    time: {
      flexShrink: 0,
      minWidth: 40,
      fontSize: 12,
      textAlign: "center",
      fontVariantNumeric: "tabular-nums",
      color: theme.palette.text.dim,
      [floating]: {
        minWidth: 0,
        fontSize: 11,
        lineHeight: "14px",
      },
    },
    elapsed: {
      [floating]: {
        gridArea: "elapsed",
        justifySelf: "start",
      },
    },
    duration: {
      [floating]: {
        gridArea: "duration",
        justifySelf: "end",
      },
    },
    scrubber: {
      position: "relative",
      flexGrow: 1,
      minWidth: 60,
      height: SCRUBBER_HEIGHT,
      [floating]: {
        gridArea: "scrubber",
      },
    },
    scrubberRail: {
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      height: 4,
      transform: "translateY(-50%)",
      borderRadius: 999,
      background: theme.palette.greyAlpha(0.14),
      overflow: "hidden",
      pointerEvents: "none",
    },
    scrubberFill: {
      height: "100%",
      borderRadius: "inherit",
      background: theme.palette.primary.main,
    },
    scrubberInput: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      margin: 0,
      padding: 0,
      appearance: "none",
      background: "transparent",
      cursor: "pointer",
      "&:disabled": {
        cursor: "default",
      },
      "&:focus-visible": {
        outline: `2px solid ${theme.palette.primary.main}`,
        outlineOffset: 2,
        borderRadius: 4,
      },
      "&::-webkit-slider-runnable-track": scrubberTrack,
      "&::-moz-range-track": scrubberTrack,
      "&::-webkit-slider-thumb": {
        ...scrubberThumb,
        marginTop: (SCRUBBER_HEIGHT - NARRATION_SCRUBBER_THUMB_SIZE) / 2,
      },
      "&::-moz-range-thumb": scrubberThumb,
      "&:disabled::-webkit-slider-thumb": {
        opacity: 0,
      },
      "&:disabled::-moz-range-thumb": {
        opacity: 0,
      },
    },
    // A <select> without the browser's drawing of one: just the speed, which
    // opens the usual menu when it's clicked
    rateSelect: {
      flexShrink: 0,
      marginLeft: "auto",
      minWidth: 34,
      padding: "5px 8px",
      appearance: "none",
      // Makes it as wide as the speed that's chosen, rather than the widest of
      // them, in the browsers that have this
      fieldSizing: "content",
      fontFamily: "inherit",
      fontSize: 12,
      fontWeight: 600,
      fontVariantNumeric: "tabular-nums",
      textAlign: "center",
      textAlignLast: "center",
      color: theme.palette.text.normal,
      background: theme.palette.greyAlpha(0.06),
      border: "none",
      borderRadius: 999,
      cursor: "pointer",
      transition: "background 120ms ease-out",
      "&:hover": {
        background: theme.palette.greyAlpha(0.11),
      },
      [floating]: {
        gridArea: "speed",
        justifySelf: "start",
        marginLeft: 0,
      },
    },
    nowReading: {
      padding: "8px 16px 0",
      fontSize: 12,
      color: theme.palette.text.dim,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      [floating]: {
        padding: "10px 12px 0",
      },
    },
    // Takes the place of the play button's icon while there's something to
    // wait for. The site's loading indicator is wider than the button, so it's
    // scaled down to fit.
    playButtonSpinner: {
      flexShrink: 0,
      transform: "scale(0.6)",
    },
    // Says what the spinner is for, to screen readers
    status: {
      position: "absolute",
      width: 1,
      height: 1,
      overflow: "hidden",
      clipPath: "inset(50%)",
      whiteSpace: "nowrap",
    },
    error: {
      padding: "0 16px 8px",
      color: theme.palette.text.error2,
      overflowWrap: "anywhere",
    },
  };
});
