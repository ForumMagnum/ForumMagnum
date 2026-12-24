import React, { Suspense, useRef } from 'react';
import classNames from 'classnames';
import dynamic from 'next/dynamic';
import { defineStyles, useStyles } from '../hooks/useStyles';
import { usePreloadNearViewport } from '../hooks/usePreloadNearViewport';
import { contentEditableStyles } from '../lexical/ui/contentEditableStyles';
import Loading from '../vulcan-core/Loading';
import { focusLexicalEditorWhenReady } from './focusLexicalEditor';
import type { LexicalEditorProps } from './LexicalEditor';

const LexicalEditor = dynamic(() => import('./LexicalEditor'));

const styles = defineStyles('LexicalCommentEditor', () => ({
  unloadedEditor: {
    position: 'relative',
  },
}));

/**
 * The Lexical editor for writing a comment. The editor's code is large, and most
 * people who read a post don't write a comment, so it's only loaded when it gets
 * close to the viewport. Until then this looks like an empty editor. If that
 * still has the focus when the editor has loaded, the focus moves to the editor;
 * it doesn't count as focusing the comment form until then.
 */
const LexicalCommentEditor = (props: LexicalEditorProps) => {
  const classes = useStyles(styles);
  const editorClasses = useStyles(contentEditableStyles);
  const containerRef = useRef<HTMLDivElement>(null);
  const isUnloadedEditorFocused = useRef(false);
  const { ref: preloadRef, shouldPreload } = usePreloadNearViewport<HTMLDivElement>();

  const onReady = () => {
    // React doesn't call onBlur for an element that was removed while it had the
    // focus. The focus is then on the body, or on the dialog that this is in.
    if (isUnloadedEditorFocused.current && document.activeElement?.contains(containerRef.current)) {
      focusLexicalEditorWhenReady(containerRef.current);
    }
    isUnloadedEditorFocused.current = false;
    props.onReady?.();
  };

  const unloadedEditor = <div
    className={classes.unloadedEditor}
    tabIndex={0}
    data-unloaded-editor
    onFocus={(ev) => {
      ev.stopPropagation();
      isUnloadedEditorFocused.current = true;
    }}
    onBlur={() => {
      isUnloadedEditorFocused.current = false;
    }}
  >
    <div className={classNames(editorClasses.root, editorClasses.rootComment)}>
      {props.data?.trim() && <Loading />}
    </div>
    {!props.data?.trim() && <div className={classNames(editorClasses.placeholder, editorClasses.placeholderComment)}>
      {props.placeholder}
    </div>}
  </div>

  return <div ref={containerRef}>
    {shouldPreload
      ? <Suspense fallback={unloadedEditor}><LexicalEditor {...props} onReady={onReady} /></Suspense>
      : <div ref={preloadRef}>{unloadedEditor}</div>
    }
  </div>
}

export default LexicalCommentEditor;
