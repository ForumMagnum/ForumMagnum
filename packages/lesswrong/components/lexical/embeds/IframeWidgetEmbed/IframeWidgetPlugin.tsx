'use client';
import React, { type JSX, useState, useEffect, useCallback, useMemo, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';

import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {useLexicalEditable} from '@lexical/react/useLexicalEditable';
import {$insertNodeToNearestRoot, mergeRegister} from '@lexical/utils';
import {
  $getNodeByKey,
  $createTextNode,
  $isLineBreakNode,
  $isElementNode,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  LexicalCommand,
  LexicalEditor,
} from 'lexical';
import {useMessages} from '@/components/common/withMessages';
import { randomId } from '@/lib/random';
import { SENTINEL_PARAGRAPH_CSS_CLASS } from '@/components/editor/lexicalPlugins/blockCursorNavigation/SentinelParagraphNode';
import { isFloatWidth, type IframeWidgetLayout } from '@/lib/lexical/iframeWidgetLayout';
import { getEditorIframeWidgetFloatStyles } from '@/themes/iframeWidgetFloatStyles';

import {$createIframeWidgetNode, $isIframeWidgetNode, IframeWidgetNode, setIframeWidgetLayoutAttributes} from './IframeWidgetNode';
import {IframeWidgetClearNode} from './IframeWidgetClearNode';
import {IFRAME_DEFAULT_HEIGHT, type IframeWidgetFit} from './iframeResizeScript';
import {IframeWidgetFrame} from './IframeWidgetFrame';
import {IframeWidgetLayoutMenu} from './IframeWidgetLayoutMenu';
import {IframeWidgetBlankLinesHint} from './IframeWidgetBlankLinesHint';
import {IframeWidgetLinkedStateContext, createIframeWidgetLinkedStateGroup} from './iframeWidgetLinkedState';
import {
  $insertWidgetClearAtSelection,
  getAutoScrollSpeed,
  getContentBoxExtent,
  getDropTarget,
  getLayoutForEdgeDrag,
  moveWidgetByOneBlock,
  moveWidgetToDropTarget,
  setWidgetLayout,
  trackPointerDrag,
  type WidgetDropTarget,
  type WidgetEdge,
  type WidgetMoveDirection,
} from './iframeWidgetEditing';
import {useEditorLayoutMeasurement} from './useEditorLayoutMeasurement';
import {defineStyles, useStyles} from '@/components/hooks/useStyles';
import ForumIcon from '@/components/common/ForumIcon';
import { CodeIcon } from '../../icons/CodeIcon';

export const INSERT_IFRAME_WIDGET_COMMAND: LexicalCommand<string | undefined> = createCommand(
  'INSERT_IFRAME_WIDGET_COMMAND',
);

export const INSERT_IFRAME_WIDGET_CLEAR_COMMAND: LexicalCommand<void> = createCommand(
  'INSERT_IFRAME_WIDGET_CLEAR_COMMAND',
);

const PREVIEW_MODE_CLASS = 'iframe-widget-preview-mode';

/** Text smaller than this, as displayed, gets a warning in the editor. */
const MIN_READABLE_TEXT_SIZE = 7;

function updateWidgetGutter(key: string, editor: LexicalEditor): void {
  const element = editor.getElementByKey(key);
  if (!element) return;
  editor.getEditorState().read(() => {
    const node = $getNodeByKey(key);
    if (!node || !$isElementNode(node)) return;
    const children = node.getChildren();
    let gutter = '1';
    let count = 1;
    for (const child of children) {
      if ($isLineBreakNode(child)) {
        gutter += '\n' + ++count;
      }
    }
    element.setAttribute('data-gutter', gutter);
    element.style.setProperty('--gutter-chars', String(String(count).length));
  });
}

const styles = defineStyles('IframeWidgetPlugin', (theme: ThemeType) => ({
  '@global': getEditorIframeWidgetFloatStyles(),
  controlButton: {
    width: 28,
    height: 28,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: theme.palette.grey[200],
    borderRadius: 4,
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    color: theme.palette.grey[800],
    opacity: 0.6,
    '&:hover': {
      background: theme.palette.grey[300],
      opacity: 0.8,
    },
  },
  codeToggle: {
    position: 'absolute',
    zIndex: 2,
  },
  previewOverlay: {
    position: 'absolute',
    zIndex: 1,
    borderRadius: 4,
    outline: '1px solid transparent',
    '&:hover, &:focus-within': {
      outlineColor: theme.palette.greyAlpha(0.2),
    },
    '&:hover $controls, &:focus-within $controls, &:hover $grip, &:hover $resizeHandle::after': {
      opacity: 1,
    },
  },
  previewOverlayDragging: {
    outlineColor: theme.palette.primary.main,
    '& $resizeHandle::after': {
      opacity: 1,
    },
  },
  controls: {
    position: 'absolute',
    zIndex: 2,
    top: 4,
    right: 4,
    display: 'flex',
    gap: 4,
    opacity: 0,
    '@media (hover: none)': {
      opacity: 1,
    },
  },
  grip: {
    position: 'absolute',
    zIndex: 2,
    top: 4,
    left: 4,
    cursor: 'grab',
    touchAction: 'none',
    opacity: 0,
    '@media (hover: none)': {
      opacity: 1,
    },
  },
  resizeHandle: {
    position: 'absolute',
    zIndex: 2,
    top: 0,
    bottom: 0,
    width: 12,
    cursor: 'ew-resize',
    touchAction: 'none',
    '&::after': {
      content: '""',
      position: 'absolute',
      top: '50%',
      left: 4,
      width: 4,
      height: 32,
      maxHeight: '60%',
      borderRadius: 2,
      transform: 'translateY(-50%)',
      background: theme.palette.grey[600],
      opacity: 0,
      '@media (hover: none)': {
        opacity: 1,
      },
    },
  },
  resizeHandleLeft: {
    left: -6,
  },
  resizeHandleRight: {
    right: -6,
  },
  resizeLabel: {
    position: 'absolute',
    zIndex: 3,
    top: 4,
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '2px 8px',
    borderRadius: 4,
    background: theme.palette.grey[800],
    color: theme.palette.grey[0],
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 12,
    lineHeight: '16px',
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
  },
  fitWarning: {
    position: 'absolute',
    zIndex: 2,
    left: 4,
    bottom: 4,
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: '2px 6px',
    borderRadius: 4,
    background: theme.palette.grey[0],
    border: theme.palette.greyBorder('1px', 0.2),
    color: theme.palette.text.warning,
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 12,
    lineHeight: '16px',
  },
  dropIndicator: {
    position: 'absolute',
    zIndex: 3,
    height: 2,
    marginTop: -1,
    background: theme.palette.primary.main,
    pointerEvents: 'none',
  },
  iframe: {
    display: 'block',
    width: '100%',
    border: 'none',
  },
  emptyPreview: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    color: theme.palette.grey[500],
    fontStyle: 'italic',
    fontFamily: 'sans-serif',
  },
  icon: {
    width: 16,
    height: 16,
  },
}));

interface WidgetPlacement {
  layout: IframeWidgetLayout;
  canBeFloated: boolean;
}

interface WidgetState extends WidgetPlacement {
  viewMode: 'code' | 'preview';
  previewHeight: number;
  htmlContent: string;
  apiVersion: number;
}

function isSameLayout(a: IframeWidgetLayout, b: IframeWidgetLayout): boolean {
  return a.width === b.width && a.side === b.side;
}

function isSamePlacement(a: WidgetPlacement, b: WidgetPlacement): boolean {
  return a.canBeFloated === b.canBeFloated && isSameLayout(a.layout, b.layout);
}

function stripDeletedMarkupFromSrcdoc(srcdoc: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(srcdoc, 'text/html');
  doc.querySelectorAll('del').forEach((node) => node.remove());
  return doc.documentElement.outerHTML;
}

function applyPreviewModeToDOM(
  editor: LexicalEditor,
  nodeKey: string,
  previewHeight: number,
): void {
  const elem = editor.getElementByKey(nodeKey);
  if (!elem) return;
  elem.classList.add(PREVIEW_MODE_CLASS);
  elem.dataset.view = 'preview';
  elem.style.height = `${previewHeight}px`;
}

function removePreviewModeFromDOM(
  editor: LexicalEditor,
  nodeKey: string,
): void {
  const elem = editor.getElementByKey(nodeKey);
  if (!elem) return;
  elem.classList.remove(PREVIEW_MODE_CLASS);
  delete elem.dataset.view;
  elem.style.removeProperty('height');
}

function readCodeContent(editor: LexicalEditor, nodeKey: string): string {
  let content = '';
  editor.getEditorState().read(() => {
    const node = $getNodeByKey(nodeKey);
    if (node) {
      content = node.getTextContent();
    }
  });
  return content;
}

interface OverlayPosition {
  top: number;
  left: number;
  width: number;
  /** Whether the widget is floated right now, which depends on the width of the editor as well as on its layout. */
  isFloated: boolean;
}

interface DropIndicatorPosition {
  top: number;
  left: number;
  width: number;
}

function usePositionTracking(
  editor: LexicalEditor,
  anchorElem: HTMLElement | undefined,
  widgets: Map<string, WidgetState>,
): { positions: Map<string, OverlayPosition>, remeasure: () => void } {
  const [positions, setPositions] = useState<Map<string, OverlayPosition>>(new Map());

  const measure = useCallback(() => {
    if (!anchorElem) return;
    const anchorRect = anchorElem.getBoundingClientRect();
    const next = new Map<string, OverlayPosition>();
    for (const [key, state] of widgets) {
      if (state.viewMode !== 'preview') continue;
      const elem = editor.getElementByKey(key);
      if (!elem) continue;
      const elemRect = elem.getBoundingClientRect();
      next.set(key, {
        top: elemRect.top - anchorRect.top + anchorElem.scrollTop,
        left: elemRect.left - anchorRect.left + anchorElem.scrollLeft,
        width: elemRect.width,
        isFloated: getComputedStyle(elem).float !== 'none',
      });
    }
    setPositions((prev) => {
      let changed = prev.size !== next.size;
      const merged = new Map<string, OverlayPosition>();
      for (const [key, pos] of next) {
        const prevPos = prev.get(key);
        if (prevPos && prevPos.top === pos.top && prevPos.left === pos.left
          && prevPos.width === pos.width && prevPos.isFloated === pos.isFloated) {
          merged.set(key, prevPos);
        } else {
          merged.set(key, pos);
          changed = true;
        }
      }
      return changed ? merged : prev;
    });
  }, [editor, anchorElem, widgets]);

  useEditorLayoutMeasurement(editor, anchorElem, measure);

  return { positions, remeasure: measure };
}

/** A drag of one of a widget's edges that's in progress, and the layout it has got the widget to so far. */
interface WidgetResizeDrag {
  edge: WidgetEdge;
  layout: IframeWidgetLayout;
}

/**
 * Resizing a widget by dragging one of its edges. While the drag is in
 * progress the new layout is shown by setting it on the widget's DOM element
 * only; it's set on the node when the drag ends, so that the whole drag is
 * one change to the document.
 */
function useWidgetResizeGesture({ editor, nodeKey, layout, onCommit, remeasure }: {
  editor: LexicalEditor;
  nodeKey: string;
  layout: IframeWidgetLayout;
  onCommit: (layout: IframeWidgetLayout) => boolean;
  remeasure: () => void;
}) {
  const [drag, setDrag] = useState<WidgetResizeDrag | null>(null);

  const start = useCallback((edge: WidgetEdge, event: React.PointerEvent<HTMLElement>) => {
    const widgetElement = editor.getElementByKey(nodeKey);
    const rootElement = editor.getRootElement();
    if (!widgetElement || !rootElement || event.button !== 0) return;
    event.preventDefault();
    let draggedLayout = layout;
    const showLayout = (shownLayout: IframeWidgetLayout) => {
      setIframeWidgetLayoutAttributes(widgetElement, shownLayout);
      remeasure();
    };

    trackPointerDrag(event, {
      onMove: (moveEvent) => {
        draggedLayout = getLayoutForEdgeDrag(edge, moveEvent.clientX, getContentBoxExtent(rootElement));
        setDrag({ edge, layout: draggedLayout });
        showLayout(draggedLayout);
      },
      onEnd: (released) => {
        setDrag(null);
        const committed = released && !isSameLayout(draggedLayout, layout) && onCommit(draggedLayout);
        if (!committed) {
          showLayout(layout);
        }
      },
    });
  }, [editor, nodeKey, layout, onCommit, remeasure]);

  return { drag, start };
}

/**
 * Moving a widget by dragging its grip. A line shows which two blocks the
 * widget would go between; a floated widget sits beside the blocks that come
 * after it.
 */
function useWidgetMoveGesture({ editor, nodeKey, anchorElem, onDrop }: {
  editor: LexicalEditor;
  nodeKey: string;
  anchorElem: HTMLElement;
  onDrop: (target: WidgetDropTarget) => void;
}) {
  const [indicator, setIndicator] = useState<DropIndicatorPosition | null>(null);

  const start = useCallback((event: React.PointerEvent<HTMLElement>) => {
    const widgetElement = editor.getElementByKey(nodeKey);
    const rootElement = editor.getRootElement();
    if (!widgetElement || !rootElement || event.button !== 0) return;
    event.preventDefault();
    const blocks = Array.from(rootElement.children).filter((child): child is HTMLElement => (
      child instanceof HTMLElement && child !== widgetElement && !child.classList.contains(SENTINEL_PARAGRAPH_CSS_CLASS)
    ));
    let pointerY = event.clientY;
    let target: WidgetDropTarget | null = null;
    let scrollFrame: number | null = null;

    const updateTarget = () => {
      target = getDropTarget(blocks, pointerY);
      if (!target) {
        setIndicator(null);
        return;
      }
      const anchorRect = anchorElem.getBoundingClientRect();
      const column = getContentBoxExtent(rootElement);
      setIndicator({
        top: target.clientY - anchorRect.top + anchorElem.scrollTop,
        left: column.left - anchorRect.left + anchorElem.scrollLeft,
        width: column.right - column.left,
      });
    };
    const scrollWhileNearEdge = () => {
      const speed = getAutoScrollSpeed(pointerY, window.innerHeight);
      if (speed !== 0) {
        window.scrollBy(0, speed);
        updateTarget();
      }
      scrollFrame = requestAnimationFrame(scrollWhileNearEdge);
    };

    trackPointerDrag(event, {
      onMove: (moveEvent) => {
        pointerY = moveEvent.clientY;
        updateTarget();
      },
      onEnd: (released) => {
        if (scrollFrame !== null) cancelAnimationFrame(scrollFrame);
        setIndicator(null);
        if (released && target) {
          onDrop(target);
        }
      },
    });
    updateTarget();
    scrollFrame = requestAnimationFrame(scrollWhileNearEdge);
  }, [editor, nodeKey, anchorElem, onDrop]);

  return { indicator, start };
}

/**
 * The edges of a widget that can be dragged to resize it. A full-width widget
 * can be narrowed from either side; a floated one is resized by the edge that
 * faces the text. A widget that has a fractional width but isn't floated,
 * because the editor is too narrow for it to be, has no draggable edge.
 */
function getResizableEdges(layout: IframeWidgetLayout, isFloated: boolean): WidgetEdge[] {
  if (!isFloatWidth(layout.width)) {
    return ['left', 'right'];
  }
  if (!isFloated) {
    return [];
  }
  return [layout.side === 'right' ? 'left' : 'right'];
}

function ToggleButton({
  viewMode,
  onClick,
  className,
  style,
}: {
  viewMode: 'code' | 'preview';
  onClick: () => void;
  className: string;
  style?: React.CSSProperties;
}) {
  const classes = useStyles(styles);

  const title = viewMode === 'code' ? 'Switch to preview' : 'Switch to code';
  return (
    <button
      className={className}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); onClick(); }}
      title={title}
      type="button"
      tabIndex={-1}
      style={style}
    >
      {viewMode === 'code' ? <ForumIcon icon="Eye" className={classes.icon} /> : <CodeIcon />}
    </button>
  );
}

function SmallTextWarning({ fit }: { fit: IframeWidgetFit | null }) {
  const classes = useStyles(styles);
  if (!fit || fit.minTextSize === null || fit.minTextSize >= MIN_READABLE_TEXT_SIZE) {
    return null;
  }
  const description = `Some text in this widget is only ${fit.minTextSize.toFixed(1)}px tall at this width. Make the widget wider, or its text larger.`;
  return (
    <div className={classes.fitWarning} title={description}>
      <ForumIcon icon="Warning" className={classes.icon} />
      Small text
    </div>
  );
}

const IframeWidgetOverlay = React.memo(function IframeWidgetOverlay({
  nodeKey,
  state,
  position,
  editor,
  anchorElem,
  isEditable,
  onToggle,
  onIframeResize,
  onLayoutChange,
  onMove,
  onDrop,
  remeasure,
}: {
  nodeKey: string;
  state: WidgetState;
  position: OverlayPosition | undefined;
  editor: LexicalEditor;
  anchorElem: HTMLElement;
  isEditable: boolean;
  onToggle: (nodeKey: string) => void;
  onIframeResize: (nodeKey: string, height: number) => void;
  onLayoutChange: (nodeKey: string, layout: IframeWidgetLayout) => boolean;
  onMove: (nodeKey: string, direction: WidgetMoveDirection) => void;
  onDrop: (nodeKey: string, target: WidgetDropTarget) => void;
  remeasure: () => void;
}) {
  const classes = useStyles(styles);
  const [fit, setFit] = useState<IframeWidgetFit | null>(null);

  const handleResize = useCallback((height: number) => onIframeResize(nodeKey, height), [onIframeResize, nodeKey]);
  const handleToggleClick = useCallback(() => onToggle(nodeKey), [onToggle, nodeKey]);
  const handleLayoutChange = useCallback((layout: IframeWidgetLayout) => onLayoutChange(nodeKey, layout), [onLayoutChange, nodeKey]);
  const handleMove = useCallback((direction: WidgetMoveDirection) => onMove(nodeKey, direction), [onMove, nodeKey]);
  const handleDrop = useCallback((target: WidgetDropTarget) => onDrop(nodeKey, target), [onDrop, nodeKey]);

  const resizeGesture = useWidgetResizeGesture({ editor, nodeKey, layout: state.layout, onCommit: handleLayoutChange, remeasure });
  const moveGesture = useWidgetMoveGesture({ editor, nodeKey, anchorElem, onDrop: handleDrop });

  const srcdoc = useMemo(
    () => state.htmlContent.trim()
      ? stripDeletedMarkupFromSrcdoc(state.htmlContent)
      : '',
    [state.htmlContent],
  );

  if (state.viewMode !== 'preview' || !position) return null;

  const canChangeLayout = isEditable && state.canBeFloated;
  const resizableEdges = canChangeLayout ? getResizableEdges(state.layout, position.isFloated) : [];
  // A drag ends when its handle is removed, so the handle being dragged stays
  // for as long as the drag does. Otherwise it would go as soon as the drag
  // stopped the widget being floated, which dragging it out to full width does:
  // `position.isFloated` follows the layout that the drag is showing, while
  // `state.layout` is still the one from before it.
  const shownResizeHandles = resizeGesture.drag ? [resizeGesture.drag.edge] : resizableEdges;
  const isDragging = !!resizeGesture.drag || !!moveGesture.indicator;

  return <>
    <div
      className={classNames(classes.previewOverlay, isDragging && classes.previewOverlayDragging)}
      style={{ top: position.top, left: position.left, width: position.width }}
    >
      {canChangeLayout && (
        <button
          type="button"
          className={classNames(classes.controlButton, classes.grip)}
          onPointerDown={moveGesture.start}
          title="Drag to move"
          aria-label="Drag to move"
          tabIndex={-1}
        >
          <ForumIcon icon="DragIndicator" className={classes.icon} />
        </button>
      )}
      <div className={classes.controls}>
        {isEditable && (
          <IframeWidgetLayoutMenu
            layout={state.layout}
            canBeFloated={state.canBeFloated}
            buttonClassName={classes.controlButton}
            onLayoutChange={handleLayoutChange}
            onMove={handleMove}
          />
        )}
        <ToggleButton viewMode="preview" onClick={handleToggleClick} className={classes.controlButton} />
      </div>
      {shownResizeHandles.map((edge) => (
        <div
          key={edge}
          className={classNames(classes.resizeHandle, edge === 'left' ? classes.resizeHandleLeft : classes.resizeHandleRight)}
          onPointerDown={(event) => resizeGesture.start(edge, event)}
        />
      ))}
      {resizeGesture.drag && (
        <div className={classes.resizeLabel}>
          {isFloatWidth(resizeGesture.drag.layout.width) ? `${resizeGesture.drag.layout.width}%` : 'Full width'}
        </div>
      )}
      {srcdoc ? (
        <IframeWidgetFrame
          srcdoc={srcdoc}
          apiVersion={state.apiVersion}
          title="Embedded widget preview"
          height={state.previewHeight}
          onResize={handleResize}
          onFit={setFit}
          className={classes.iframe}
        />
      ) : (
        <div className={classes.emptyPreview}>No HTML content</div>
      )}
      {srcdoc && <SmallTextWarning fit={fit} />}
    </div>
    {moveGesture.indicator && <div className={classes.dropIndicator} style={moveGesture.indicator} />}
  </>;
});

const IframeWidgetCodeToggle = React.memo(function IframeWidgetCodeToggle({
  nodeKey,
  editor,
  anchorElem,
  onToggle,
}: {
  nodeKey: string;
  editor: LexicalEditor;
  anchorElem: HTMLElement;
  onToggle: (nodeKey: string) => void;
}) {
  const classes = useStyles(styles);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);

  const measure = useCallback(() => {
    const elem = editor.getElementByKey(nodeKey);
    if (!elem) return;
    const codeRect = elem.getBoundingClientRect();
    const anchorRect = anchorElem.getBoundingClientRect();
    const top = codeRect.top - anchorRect.top + anchorElem.scrollTop + 4;
    const right = anchorRect.right - codeRect.right + 4;
    setPosition((prev) => (prev && prev.top === top && prev.right === right ? prev : { top, right }));
  }, [editor, nodeKey, anchorElem]);
  useEditorLayoutMeasurement(editor, anchorElem, measure);

  const handleToggleClick = useCallback(() => onToggle(nodeKey), [onToggle, nodeKey]);

  if (!position) return null;

  return (
    <ToggleButton
      viewMode="code"
      onClick={handleToggleClick}
      className={classNames(classes.controlButton, classes.codeToggle)}
      style={{ top: position.top, right: position.right }}
    />
  );
});

export default function IframeWidgetPlugin({
  anchorElem,
  isSuggestionMode,
}: {
  anchorElem?: HTMLElement;
  isSuggestionMode?: boolean;
}): JSX.Element | null {
  const [editor] = useLexicalComposerContext();
  const isEditable = useLexicalEditable();
  const {flash} = useMessages();
  const [widgets, setWidgets] = useState<Map<string, WidgetState>>(new Map);
  const [linkedStateGroup] = useState(createIframeWidgetLinkedStateGroup);
  const widgetsRef = useRef(widgets);
  widgetsRef.current = widgets;

  useEffect(() => {
    if (!editor.hasNodes([IframeWidgetNode, IframeWidgetClearNode])) {
      throw new Error('IframeWidgetPlugin: IframeWidgetNode or IframeWidgetClearNode not registered on editor');
    }

    return mergeRegister(
      editor.registerCommand<string | undefined>(
        INSERT_IFRAME_WIDGET_COMMAND,
        (payload) => {
          if (isSuggestionMode) {
            flash({
              messageString: 'Iframe widgets are not supported in suggestion mode',
              type: 'error',
            });
            return true;
          }
          const node = $createIframeWidgetNode(randomId());
          if (payload) {
            node.append($createTextNode(payload));
          }
          $insertNodeToNearestRoot(node);
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      editor.registerCommand(
        INSERT_IFRAME_WIDGET_CLEAR_COMMAND,
        () => {
          if (isSuggestionMode) {
            flash({
              messageString: 'Widget layout can\'t be changed in suggestion mode',
              type: 'error',
            });
            return true;
          }
          return $insertWidgetClearAtSelection();
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      editor.registerMutationListener(IframeWidgetNode, (mutations) => {
        const tracked = widgetsRef.current;
        const removed: string[] = [];
        const added: Array<{ key: string; state: WidgetState }> = [];
        const moved: Array<{ key: string; placement: WidgetPlacement }> = [];
        editor.getEditorState().read(() => {
          for (const [key, type] of mutations) {
            if (type === 'destroyed') {
              if (tracked.has(key)) removed.push(key);
              continue;
            }
            const node = $getNodeByKey(key);
            if (!$isIframeWidgetNode(node)) continue;
            const placement: WidgetPlacement = { layout: node.getLayout(), canBeFloated: node.canBeFloated() };
            const trackedState = tracked.get(key);
            if (trackedState) {
              if (!isSamePlacement(trackedState, placement)) moved.push({ key, placement });
              continue;
            }
            const htmlContent = node.getTextContent();
            const hasContent = htmlContent.trim().length > 0;
            added.push({
              key,
              state: {
                viewMode: hasContent ? 'preview' : 'code',
                previewHeight: IFRAME_DEFAULT_HEIGHT,
                htmlContent: hasContent ? htmlContent : '',
                apiVersion: node.getApiVersion(),
                ...placement,
              },
            });
          }
        });
        if (removed.length === 0 && added.length === 0 && moved.length === 0) return;
        setWidgets((prev) => {
          const next = new Map(prev);
          for (const key of removed) next.delete(key);
          for (const { key, state } of added) {
            if (!next.has(key)) next.set(key, state);
          }
          for (const { key, placement } of moved) {
            const state = next.get(key);
            if (state) next.set(key, { ...state, ...placement });
          }
          return next;
        });
        for (const { key, state } of added) {
          if (state.viewMode === 'preview') {
            applyPreviewModeToDOM(editor, key, state.previewHeight);
          }
        }
      }, {skipInitialization: false}),
      editor.registerMutationListener(IframeWidgetNode, (mutations) => {
        for (const [key, type] of mutations) {
          if (type !== 'destroyed') {
            updateWidgetGutter(key, editor);
          }
        }
      }, {skipInitialization: false}),
    );
  }, [editor, isSuggestionMode, flash]);

  // Apply/remove preview-mode CSS on code block DOM elements.
  // useLayoutEffect ensures this runs before position measurement
  // (declared in usePositionTracking below), so the overlay sees the
  // collapsed spacer dimensions rather than the full code block.
  useLayoutEffect(() => {
    for (const [key, state] of widgets) {
      if (state.viewMode === 'preview') {
        applyPreviewModeToDOM(editor, key, state.previewHeight);
      } else {
        removePreviewModeFromDOM(editor, key);
      }
    }
  }, [editor, widgets]);

  const widgetKeys = Array.from(widgets.keys());
  const { positions, remeasure } = usePositionTracking(editor, anchorElem, widgets);

  const handleToggle = useCallback((key: string) => {
    setWidgets((prev) => {
      const next = new Map(prev);
      const state = next.get(key);
      if (!state) return prev;
      if (state.viewMode === 'code') {
        const htmlContent = readCodeContent(editor, key);
        next.set(key, { ...state, viewMode: 'preview', htmlContent });
      } else {
        next.set(key, { ...state, viewMode: 'code' });
      }
      return next;
    });
  }, [editor]);

  const handleIframeResize = useCallback((key: string, height: number) => {
    setWidgets((prev) => {
      const next = new Map(prev);
      const state = next.get(key);
      if (!state) return prev;
      next.set(key, { ...state, previewHeight: height });
      return next;
    });
    applyPreviewModeToDOM(editor, key, height);
  }, [editor]);

  const mayChangeLayout = useCallback(() => {
    if (isSuggestionMode) {
      flash({
        messageString: 'Widget layout can\'t be changed in suggestion mode',
        type: 'error',
      });
    }
    return !isSuggestionMode;
  }, [isSuggestionMode, flash]);

  const handleLayoutChange = useCallback((key: string, layout: IframeWidgetLayout) => {
    if (!mayChangeLayout()) return false;
    setWidgetLayout(editor, key, layout);
    return true;
  }, [editor, mayChangeLayout]);

  const handleMove = useCallback((key: string, direction: WidgetMoveDirection) => {
    if (mayChangeLayout()) moveWidgetByOneBlock(editor, key, direction);
  }, [editor, mayChangeLayout]);

  const handleDrop = useCallback((key: string, target: WidgetDropTarget) => {
    if (mayChangeLayout()) moveWidgetToDropTarget(editor, key, target);
  }, [editor, mayChangeLayout]);

  if (!anchorElem) return null;

  return createPortal(
    <IframeWidgetLinkedStateContext.Provider value={linkedStateGroup}>
      {widgetKeys.map((key) => {
        const state = widgets.get(key)!;
        if (state.viewMode === 'code') {
          return (
            <IframeWidgetCodeToggle
              key={key}
              nodeKey={key}
              editor={editor}
              anchorElem={anchorElem}
              onToggle={handleToggle}
            />
          );
        }
        return (
          <IframeWidgetOverlay
            key={key}
            nodeKey={key}
            state={state}
            position={positions.get(key)}
            editor={editor}
            anchorElem={anchorElem}
            isEditable={isEditable}
            onToggle={handleToggle}
            onIframeResize={handleIframeResize}
            onLayoutChange={handleLayoutChange}
            onMove={handleMove}
            onDrop={handleDrop}
            remeasure={remeasure}
          />
        );
      })}
      {isEditable && <IframeWidgetBlankLinesHint editor={editor} anchorElem={anchorElem} />}
    </IframeWidgetLinkedStateContext.Provider>,
    anchorElem,
  );
}
