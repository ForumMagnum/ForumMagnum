import { useIsAboveBreakpoint } from "@/components/hooks/useScreenWidth";
import { breakpoints } from "@/lib/breakpoints";

/**
 * Where the narration player goes on the screen, and how it tells the rest of
 * the page what it's covering, so that other things that are fixed to the
 * bottom of the screen can keep clear of it.
 *
 * The player is laid out in one of three ways, by the width of the screen:
 *  - docked: on a phone, it's a bar across the bottom of the screen.
 *  - bottomRight: wider than that, it's a card that floats in the bottom-right
 *    corner of the screen.
 *  - topRight: on screens wide enough that post pages have a margin at the
 *    right for the card to fit in, it floats at the top of that margin: under
 *    the buttons at the top of the post until the page is scrolled, and then
 *    at the top of the screen (see LWPostsPageHeader, which places it).
 * While it's at the bottom of the screen, it sets a class on the body that
 * says which of the first two it is, and a custom property with its height.
 */
export type NarrationPlayerPlacement = "docked"|"bottomRight"|"topRight";

export interface NarrationPlayerMediaQueries {
  docked: string
  bottomRight: string
  topRight: string
  /** Either of the two where it's a floating card */
  floating: string
}

/** Media queries for the widths at which the player has each placement. They have to agree with useNarrationPlayerPlacement. */
export function getNarrationPlayerMediaQueries(): NarrationPlayerMediaQueries {
  const floating = breakpoints.up("sm");
  const narrowerThanTopRight = breakpoints.down("md").replace("@media ", "");
  return {
    docked: breakpoints.down("xs"),
    bottomRight: `${floating} and ${narrowerThanTopRight}`,
    topRight: breakpoints.up("lg"),
    floating,
  };
}

export function useNarrationPlayerPlacement(): NarrationPlayerPlacement {
  const isFloating = useIsAboveBreakpoint("sm");
  const isAtTop = useIsAboveBreakpoint("lg");
  if (!isFloating) {
    return "docked";
  }
  return isAtTop ? "topRight" : "bottomRight";
}

/** On the body while the narration player is docked across the bottom of the screen */
export const NARRATION_PLAYER_DOCKED_CLASS = "narration-player-docked";
/** On the body while the narration player is floating in the bottom-right corner of the screen */
export const NARRATION_PLAYER_IN_CORNER_CLASS = "narration-player-in-corner";

const DOCK_HEIGHT_PROPERTY = "--narration-dock-height";
const CORNER_HEIGHT_PROPERTY = "--narration-corner-height";
/** The space left between the player in the corner and something that's moved up to be above it */
const CORNER_CLEARANCE = 12;

/** A CSS length: the height of the narration player if it's docked across the bottom of the screen, and otherwise zero */
export const narrationDockHeight = `var(${DOCK_HEIGHT_PROPERTY}, 0px)`;

/**
 * A CSS length for the `bottom` of something that's fixed in the bottom-right
 * corner of the screen: where it normally is, or if the narration player is
 * floating in that corner, just above the player.
 */
export function bottomClearOfNarrationPlayer(normalBottom: number): string {
  return `max(${normalBottom}px, calc(var(${CORNER_HEIGHT_PROPERTY}, 0px) + ${CORNER_CLEARANCE}px))`;
}

/** What the player is covering at the bottom of the screen */
export interface NarrationPlayerFootprint {
  placement: "docked"|"bottomRight"
  /** How far the top of the player is from the bottom of the screen */
  topEdge: number
}

function setFootprintOnPage(className: string, heightProperty: string, topEdge: number|null) {
  document.body.classList.toggle(className, topEdge !== null);
  if (topEdge === null) {
    document.documentElement.style.removeProperty(heightProperty);
  } else {
    document.documentElement.style.setProperty(heightProperty, `${topEdge}px`);
  }
}

/** Null if the player isn't at the bottom of the screen: it's closed, or at the top right */
export function publishNarrationPlayerFootprint(footprint: NarrationPlayerFootprint|null) {
  setFootprintOnPage(NARRATION_PLAYER_DOCKED_CLASS, DOCK_HEIGHT_PROPERTY, footprint?.placement === "docked" ? footprint.topEdge : null);
  setFootprintOnPage(NARRATION_PLAYER_IN_CORNER_CLASS, CORNER_HEIGHT_PROPERTY, footprint?.placement === "bottomRight" ? footprint.topEdge : null);
}
