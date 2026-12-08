import { useEffect, useLayoutEffect } from 'react';
import type { LexicalEditor } from 'lexical';

/**
 * Calls `measure` whenever the editor's layout may have changed, for things
 * drawn over the editor that have to follow the position of something in it.
 * `measure` is called before paint when it changes, and at most once a frame
 * after that.
 */
export function useEditorLayoutMeasurement(editor: LexicalEditor, anchorElem: HTMLElement | undefined, measure: () => void): void {
  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    if (!anchorElem) return;
    let scheduledFrame: number | null = null;
    const scheduleMeasure = () => {
      if (scheduledFrame !== null) return;
      scheduledFrame = requestAnimationFrame(() => {
        scheduledFrame = null;
        measure();
      });
    };
    const unregister = editor.registerUpdateListener(scheduleMeasure);
    window.addEventListener('resize', scheduleMeasure);
    // Editor updates alone are not enough: the document reflows without any
    // Lexical update when images/iframes finish loading, when another
    // widget's spacer collapses or resizes, when fonts land, or when a
    // workspace panel resizes the editor column. Watch the editor's own
    // size — the anchor wrapper (width changes) and the contenteditable
    // root (height changes with content) — and re-measure on any of it.
    const resizeObserver = new ResizeObserver(scheduleMeasure);
    resizeObserver.observe(anchorElem);
    const rootElem = editor.getRootElement();
    if (rootElem) resizeObserver.observe(rootElem);
    return () => {
      unregister();
      window.removeEventListener('resize', scheduleMeasure);
      resizeObserver.disconnect();
      if (scheduledFrame !== null) cancelAnimationFrame(scheduledFrame);
    };
  }, [editor, anchorElem, measure]);
}
