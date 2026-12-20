import React, { useCallback, useState } from 'react';
import { $getRoot, type LexicalEditor, type LexicalNode } from 'lexical';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { $isSentinelParagraphNode } from '@/components/editor/lexicalPlugins/blockCursorNavigation/SentinelParagraphNode';
import { $isIframeWidgetNode } from './IframeWidgetNode';
import { $isBlankParagraph, replaceBlankParagraphsWithWidgetClear } from './iframeWidgetEditing';
import { useEditorLayoutMeasurement } from './useEditorLayoutMeasurement';

const MIN_BLANK_LINES_FOR_HINT = 2;

const styles = defineStyles('IframeWidgetBlankLinesHint', (theme: ThemeType) => ({
  root: {
    position: 'absolute',
    zIndex: 1,
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    pointerEvents: 'none',
    color: theme.palette.grey[600],
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 12,
    lineHeight: '16px',
  },
  button: {
    pointerEvents: 'auto',
    padding: '2px 8px',
    border: theme.palette.greyBorder('1px', 0.2),
    borderRadius: 4,
    background: theme.palette.grey[0],
    color: theme.palette.grey[800],
    fontFamily: 'inherit',
    fontSize: 'inherit',
    cursor: 'pointer',
    '&:hover': {
      background: theme.palette.grey[200],
    },
  },
}));

interface BlankLinesBesideWidget {
  paragraphKeys: string[],
  top: number,
  left: number,
  width: number,
  height: number,
}

function isSameHint(a: BlankLinesBesideWidget | null, b: BlankLinesBesideWidget | null): boolean {
  if (!a || !b) {
    return a === b;
  }
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
    && a.paragraphKeys.join() === b.paragraphKeys.join();
}

/**
 * Whether a run of blank paragraphs is being used to push what follows it
 * down past a floated widget: there are several of them, and the first is
 * beside the widget rather than below it.
 */
function isRunBesideWidget(editor: LexicalEditor, run: LexicalNode[], widget: LexicalNode | null): boolean {
  const widgetElement = widget && editor.getElementByKey(widget.getKey());
  const firstBlankElement = run[0] && editor.getElementByKey(run[0].getKey());
  if (run.length < MIN_BLANK_LINES_FOR_HINT || !widgetElement || !firstBlankElement) {
    return false;
  }
  return getComputedStyle(widgetElement).float !== 'none'
    && firstBlankElement.getBoundingClientRect().top < widgetElement.getBoundingClientRect().bottom;
}

function $findBlankLinesBesideWidget(editor: LexicalEditor): LexicalNode[] | null {
  const blocks = $getRoot().getChildren().filter((child) => !$isSentinelParagraphNode(child));
  let widget: LexicalNode | null = null;
  let run: LexicalNode[] = [];
  for (const block of blocks) {
    if ($isBlankParagraph(block)) {
      run = [...run, block];
      continue;
    }
    if (isRunBesideWidget(editor, run, widget)) {
      return run;
    }
    run = [];
    if ($isIframeWidgetNode(block)) {
      widget = block;
    }
  }
  return isRunBesideWidget(editor, run, widget) ? run : null;
}

function measureBlankLinesBesideWidget(editor: LexicalEditor, anchorElem: HTMLElement): BlankLinesBesideWidget | null {
  const run = editor.getEditorState().read(() => $findBlankLinesBesideWidget(editor));
  const firstBlankElement = run && editor.getElementByKey(run[0].getKey());
  if (!run || !firstBlankElement) {
    return null;
  }
  const rect = firstBlankElement.getBoundingClientRect();
  const anchorRect = anchorElem.getBoundingClientRect();
  return {
    paragraphKeys: run.map((paragraph) => paragraph.getKey()),
    top: rect.top - anchorRect.top + anchorElem.scrollTop,
    left: rect.left - anchorRect.left + anchorElem.scrollLeft,
    width: rect.width,
    height: rect.height,
  };
}

/**
 * Blank lines beside a floated widget only push the text below it at the
 * window width they were added at. When an author adds some, this offers the
 * widget-clear marker (see IframeWidgetClearNode) in their place.
 */
export function IframeWidgetBlankLinesHint({ editor, anchorElem }: {
  editor: LexicalEditor,
  anchorElem: HTMLElement,
}) {
  const classes = useStyles(styles);
  const [hint, setHint] = useState<BlankLinesBesideWidget | null>(null);

  const measure = useCallback(() => {
    const next = measureBlankLinesBesideWidget(editor, anchorElem);
    setHint((prev) => isSameHint(prev, next) ? prev : next);
  }, [editor, anchorElem]);
  useEditorLayoutMeasurement(editor, anchorElem, measure);

  if (!hint) {
    return null;
  }
  const { paragraphKeys, ...position } = hint;

  return (
    <div className={classes.root} style={position}>
      <span>Blank lines only clear the widget at this window width.</span>
      <button
        type="button"
        className={classes.button}
        onClick={() => replaceBlankParagraphsWithWidgetClear(editor, paragraphKeys)}
      >
        Start below widget
      </button>
    </div>
  );
}
