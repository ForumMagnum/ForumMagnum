
/**
 * Get the y-position of a DOM element by following the chain of `offsetParent`
 * links and adding up `offsetTop`.
 */
export function getOffsetChainTop(element: HTMLElement) {
  let y=0;
  let pos: AnyBecauseHard = element;
  while (pos) {
    if (pos.offsetTop) {
      y += pos.offsetTop;
    }
    pos = pos.offsetParent;
  }
  return y;
}

/**
 * Whether an element is hidden, either by `display: none` or by being in the
 * body of a closed <details>. The latter has to be checked separately because
 * some browsers still lay out the contents of a closed <details>, giving them
 * an `offsetParent` and a position as though it were open.
 */
export function isInsideCollapsedContent(element: HTMLElement): boolean {
  if (element.offsetParent === null) {
    return true;
  }
  let closedDetails = element.closest("details:not([open])");
  while (closedDetails) {
    const summary = closedDetails.querySelector(":scope > summary");
    if (!summary?.contains(element)) {
      return true;
    }
    closedDetails = closedDetails.parentElement?.closest("details:not([open])") ?? null;
  }
  return false;
}
