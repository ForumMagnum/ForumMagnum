/**
 * Where the narration player goes on the screen, and how it tells the rest of
 * the page what it's covering, so that other things that are fixed to the
 * bottom of the screen can keep clear of it.
 *
 * The player is laid out in one of two ways. On screens wide enough that post
 * pages have a margin at the right, it floats at the top of that margin: under
 * the buttons at the top of the post until the page is scrolled, and then
 * under the site's header (see LWPostsPageHeader, which places it). Otherwise
 * it's a bar docked across the bottom of the screen, and while it's open it
 * sets a class on the body, and a custom property with its height.
 */

/** The player floats from this width up, and is docked below it */
export const NARRATION_PLAYER_FLOATING_BREAKPOINT: BreakpointName = "lg";

/**
 * A media query for the widths at which the docked player is wider than a
 * phone's screen. Only there does it have room to put everything in one row;
 * a phone, and the floating player, are both narrow.
 */
export function narrationPlayerHasRoom(theme: ThemeType): string {
  const widerThanPhone = theme.breakpoints.up("sm");
  const docked = theme.breakpoints.down("md").replace("@media ", "");
  return `${widerThanPhone} and ${docked}`;
}

/** On the body while the narration player is docked across the bottom of the screen */
export const NARRATION_PLAYER_DOCKED_CLASS = "narration-player-docked";
const DOCK_HEIGHT_PROPERTY = "--narration-dock-height";

/** A CSS length: the height of the narration player if it's docked across the bottom of the screen, and otherwise zero */
export const narrationDockHeight = `var(${DOCK_HEIGHT_PROPERTY}, 0px)`;

export function publishNarrationDockHeight(height: number) {
  document.body.classList.add(NARRATION_PLAYER_DOCKED_CLASS);
  document.documentElement.style.setProperty(DOCK_HEIGHT_PROPERTY, `${height}px`);
}

export function clearNarrationDock() {
  document.body.classList.remove(NARRATION_PLAYER_DOCKED_CLASS);
  document.documentElement.style.removeProperty(DOCK_HEIGHT_PROPERTY);
}
