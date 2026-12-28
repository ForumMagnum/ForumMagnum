/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */
const VERTICAL_GAP = 10;
const HORIZONTAL_OFFSET = 5;
const SELECTION_HANDLE_CLEARANCE = 32;
const NATIVE_SELECTION_MENU_CLEARANCE = 64;

/**
 * Touch browsers show their own cut/copy/paste menu directly above the
 * selection and draw it over the page, so the toolbar goes below the selection
 * instead, past the drag handles. If the on-screen keyboard leaves no room
 * there, it goes above the native menu, or failing that at the bottom of the
 * visible area.
 */
function getTouchToolbarTop(targetRect: DOMRect, toolbarHeight: number): number {
  const viewport = window.visualViewport;
  const visibleTop = viewport?.offsetTop ?? 0;
  const visibleBottom = visibleTop + (viewport?.height ?? window.innerHeight);

  const below = targetRect.bottom + SELECTION_HANDLE_CLEARANCE;
  if (below + toolbarHeight <= visibleBottom) return below;

  const above = targetRect.top - NATIVE_SELECTION_MENU_CLEARANCE - toolbarHeight;
  if (above >= visibleTop) return above;

  return visibleBottom - toolbarHeight;
}

export function setFloatingElemPosition(
  targetRect: DOMRect | null,
  floatingElem: HTMLElement,
  anchorElem: HTMLElement,
  isLink: boolean = false,
  verticalGap: number = VERTICAL_GAP,
  horizontalOffset: number = HORIZONTAL_OFFSET,
): void {
  const scrollerElem = anchorElem.parentElement;

  if (targetRect === null || !scrollerElem) {
    floatingElem.style.opacity = '0';
    floatingElem.style.transform = 'translate(-10000px, -10000px)';
    return;
  }

  const floatingElemRect = floatingElem.getBoundingClientRect();
  const anchorElementRect = anchorElem.getBoundingClientRect();
  const editorScrollerRect = scrollerElem.getBoundingClientRect();

  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
  let top = isTouchDevice
    ? getTouchToolbarTop(targetRect, floatingElemRect.height)
    : targetRect.top - floatingElemRect.height - verticalGap;
  let left = targetRect.left - horizontalOffset;

  // Check if text is end-aligned
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const textNode = range.startContainer;
    if (textNode.nodeType === Node.ELEMENT_NODE || textNode.parentElement) {
      const textElement =
        textNode.nodeType === Node.ELEMENT_NODE
          ? (textNode as Element)
          : (textNode.parentElement as Element);
      const textAlign = window.getComputedStyle(textElement).textAlign;

      if (textAlign === 'right' || textAlign === 'end') {
        // For end-aligned text, position the toolbar relative to the text end
        left = targetRect.right - floatingElemRect.width + horizontalOffset;
      }
    }
  }

  if (!isTouchDevice && top < editorScrollerRect.top) {
    const below =
      top +
      floatingElemRect.height +
      targetRect.height +
      (verticalGap * (isLink ? 9 : 2));
    // Small editors (chat composers) sit near the viewport bottom, where
    // falling below the selection pushes the toolbar off-screen — keep the
    // above position in that case even though it escapes the scroller.
    if (below + floatingElemRect.height <= window.innerHeight || top < 0) {
      top = below;
    }
  }

  if (left + floatingElemRect.width > editorScrollerRect.right) {
    left = editorScrollerRect.right - floatingElemRect.width - horizontalOffset;
  }

  if (left < editorScrollerRect.left) {
    left = editorScrollerRect.left + horizontalOffset;
  }

  top -= anchorElementRect.top;
  left -= anchorElementRect.left;

  floatingElem.style.opacity = '1';
  floatingElem.style.transform = `translate(${left}px, ${top}px)`;
}
