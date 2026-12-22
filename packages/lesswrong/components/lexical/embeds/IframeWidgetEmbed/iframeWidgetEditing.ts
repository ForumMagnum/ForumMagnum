import {
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  type LexicalEditor,
  type LexicalNode,
  type ParagraphNode,
} from 'lexical';
import minBy from 'lodash/minBy';
import { $isSentinelParagraphNode } from '@/components/editor/lexicalPlugins/blockCursorNavigation/SentinelParagraphNode';
import { IFRAME_WIDGET_WIDTHS, IFRAME_WIDGET_FULL_WIDTH, type IframeWidgetLayout } from '@/lib/lexical/iframeWidgetLayout';
import { $isIframeWidgetNode } from './IframeWidgetNode';
import { $createIframeWidgetClearNode } from './IframeWidgetClearNode';

export type WidgetEdge = 'left' | 'right';
export const WIDGET_MOVE_DIRECTIONS = ['up', 'down'] as const;
export type WidgetMoveDirection = typeof WIDGET_MOVE_DIRECTIONS[number];

const AUTO_SCROLL_EDGE_SIZE = 60;
const MAX_AUTO_SCROLL_SPEED = 16;

interface HorizontalExtent {
  left: number,
  right: number,
}

/**
 * Where to move a widget to: before `beforeElement`, or to the end of the
 * document if that is null. `clientY` is where that boundary is on screen.
 */
export interface WidgetDropTarget {
  beforeElement: HTMLElement | null,
  clientY: number,
}

export function getContentBoxExtent(element: HTMLElement): HorizontalExtent {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return {
    left: rect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
    right: rect.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight),
  };
}

/**
 * The layout a widget is given by dragging one of its edges to `pointerX`.
 * The dragged edge follows the pointer, snapping to the widths a widget can
 * have, and the other edge stays against its side of the column; so dragging
 * the left edge inwards puts the widget on the right.
 */
export function getLayoutForEdgeDrag(edge: WidgetEdge, pointerX: number, column: HorizontalExtent): IframeWidgetLayout {
  const draggedWidth = edge === 'left' ? column.right - pointerX : pointerX - column.left;
  const fraction = draggedWidth / (column.right - column.left);
  const width = minBy(IFRAME_WIDGET_WIDTHS, (candidate) => Math.abs((candidate / 100) - fraction)) ?? IFRAME_WIDGET_FULL_WIDTH;
  return { width, side: edge === 'left' ? 'right' : 'left' };
}

/**
 * The gap between two of `blocks` (or before the first, or after the last)
 * that is nearest to `pointerY`.
 */
export function getDropTarget(blocks: HTMLElement[], pointerY: number): WidgetDropTarget | null {
  const lastBlock = blocks[blocks.length - 1];
  if (!lastBlock) {
    return null;
  }
  const targets: WidgetDropTarget[] = [
    ...blocks.map((block) => ({ beforeElement: block, clientY: block.getBoundingClientRect().top })),
    { beforeElement: null, clientY: lastBlock.getBoundingClientRect().bottom },
  ];
  return minBy(targets, (target) => Math.abs(target.clientY - pointerY)) ?? null;
}

/**
 * Follows the pointer from a press on a drag handle until the drag ends.
 * `onEnd` is told whether the pointer was released, as opposed to the drag
 * being cancelled (by the Escape key, by the browser, or by the handle being
 * taken off the page, after which it gets no more of the pointer's events).
 */
export function trackPointerDrag(
  pressEvent: React.PointerEvent<HTMLElement>,
  { onMove, onEnd }: { onMove: (event: PointerEvent) => void, onEnd: (released: boolean) => void },
): void {
  const handle = pressEvent.currentTarget;
  const { pointerId } = pressEvent;
  handle.setPointerCapture(pointerId);
  const drag = new AbortController();
  const end = (released: boolean) => {
    drag.abort();
    onEnd(released);
  };
  handle.addEventListener('pointermove', onMove, { signal: drag.signal });
  handle.addEventListener('pointerup', () => end(true), { signal: drag.signal });
  handle.addEventListener('pointercancel', () => end(false), { signal: drag.signal });
  // When the handle is removed, this is fired at the document rather than at
  // the handle. After a release it comes too late to be heard here.
  handle.ownerDocument.addEventListener('lostpointercapture', (captureEvent) => {
    if (captureEvent.pointerId === pointerId) {
      end(false);
    }
  }, { signal: drag.signal });
  window.addEventListener('keydown', (keyEvent) => {
    if (keyEvent.key === 'Escape') {
      keyEvent.preventDefault();
      keyEvent.stopPropagation();
      end(false);
    }
  }, { signal: drag.signal, capture: true });
}

/**
 * How far to scroll the window each frame while something is being dragged
 * with the pointer at `pointerY`: faster the nearer it is to the top or
 * bottom edge of the window, and not at all away from them.
 */
export function getAutoScrollSpeed(pointerY: number, viewportHeight: number): number {
  const distanceIntoTopEdge = AUTO_SCROLL_EDGE_SIZE - pointerY;
  const distanceIntoBottomEdge = pointerY - (viewportHeight - AUTO_SCROLL_EDGE_SIZE);
  const distanceIntoEdge = Math.max(distanceIntoTopEdge, distanceIntoBottomEdge, 0);
  const speed = Math.min(distanceIntoEdge / AUTO_SCROLL_EDGE_SIZE, 1) * MAX_AUTO_SCROLL_SPEED;
  return distanceIntoTopEdge > distanceIntoBottomEdge ? -speed : speed;
}

function $getContentSibling(node: LexicalNode, direction: WidgetMoveDirection): LexicalNode | null {
  const sibling = direction === 'up' ? node.getPreviousSibling() : node.getNextSibling();
  return $isSentinelParagraphNode(sibling) ? $getContentSibling(sibling, direction) : sibling;
}

export function setWidgetLayout(editor: LexicalEditor, nodeKey: string, layout: IframeWidgetLayout): void {
  editor.update(() => {
    const node = $getNodeByKey(nodeKey);
    if ($isIframeWidgetNode(node)) {
      node.setLayout(layout);
    }
  });
}

export function moveWidgetByOneBlock(editor: LexicalEditor, nodeKey: string, direction: WidgetMoveDirection): void {
  editor.update(() => {
    const node = $getNodeByKey(nodeKey);
    const sibling = node && $getContentSibling(node, direction);
    if (!node || !sibling) {
      return;
    }
    if (direction === 'up') {
      sibling.insertBefore(node);
    } else {
      sibling.insertAfter(node);
    }
  });
}

export function moveWidgetToDropTarget(editor: LexicalEditor, nodeKey: string, target: WidgetDropTarget): void {
  editor.update(() => {
    const node = $getNodeByKey(nodeKey);
    if (!node) {
      return;
    }
    const targetNode = target.beforeElement && $getNearestNodeFromDOMNode(target.beforeElement);
    const nextContentSibling = $getContentSibling(node, 'down');
    if (!targetNode) {
      if (nextContentSibling) {
        $getRoot().append(node);
      }
    } else if (!targetNode.is(nextContentSibling)) {
      targetNode.insertBefore(node);
    }
  });
}

/**
 * Makes the block the cursor is in, and everything after it, start below any
 * widget floated beside it.
 */
export function $insertWidgetClearAtSelection(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) {
    return false;
  }
  selection.anchor.getNode().getTopLevelElementOrThrow().insertBefore($createIframeWidgetClearNode());
  return true;
}

export function $isBlankParagraph(node: LexicalNode | null): node is ParagraphNode {
  return $isParagraphNode(node) && !$isSentinelParagraphNode(node) && node.getTextContent().trim() === '' && node.getChildrenSize() <= 1;
}

/**
 * Replaces a run of blank paragraphs with a widget-clear marker. If the run
 * is at the end of the document, one blank paragraph is kept after the
 * marker, so that there is somewhere to type.
 */
export function replaceBlankParagraphsWithWidgetClear(editor: LexicalEditor, paragraphKeys: string[]): void {
  editor.update(() => {
    const paragraphs = paragraphKeys.map((key) => $getNodeByKey(key)).filter($isBlankParagraph);
    const [first, ...rest] = paragraphs;
    if (!first) {
      return;
    }
    const blockAfter = $getContentSibling(paragraphs[paragraphs.length - 1], 'down');
    first.insertBefore($createIframeWidgetClearNode());
    if (blockAfter) {
      paragraphs.forEach((paragraph) => paragraph.remove());
      blockAfter.selectStart();
    } else {
      rest.forEach((paragraph) => paragraph.remove());
      first.selectStart();
    }
  });
}
