'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { gql } from '@/lib/generated/gql-codegen';
import { useLazyQuery } from '@apollo/client/react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import ForumIcon from '@/components/common/ForumIcon';
import Loading from '../vulcan-core/Loading';
import { highlightFile } from './sandboxFileSyntax';
import { formatBytes } from './formatBytes';
import { RESEARCH_SCROLLBARS_CLASSES } from '@/components/research/researchSharedStyles';
import classNames from 'classnames';

const SandboxFileQuery = gql(`
  query ResearchSandboxFile($conversationId: String!, $path: String!) {
    researchSandboxFile(conversationId: $conversationId, path: $path) {
      path
      running
      content
      truncated
      binary
      size
    }
  }
`);

function basename(path: string): string {
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

const styles = defineStyles('SandboxFileViewer', (theme: ThemeType) => ({
  pre: {
    margin: 0,
    padding: '12px 16px',
    fontSize: 12.5,
    lineHeight: 1.5,
    color: theme.palette.text.primary,
    whiteSpace: 'pre',
    tabSize: 2,
    '& .token.comment, & .token.prolog, & .token.doctype, & .token.cdata': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenComment,
    },
    '& .token.punctuation': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenPunctuation,
    },
    '& .token.property, & .token.tag, & .token.boolean, & .token.number, & .token.constant, & .token.symbol, & .token.deleted': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenProperty,
    },
    '& .token.selector, & .token.attr-name, & .token.string, & .token.char, & .token.builtin, & .token.inserted': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenSelector,
    },
    '& .token.operator, & .token.entity, & .token.url, & .token.variable': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenOperator,
    },
    '& .token.atrule, & .token.attr-value, & .token.keyword': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenAttr,
    },
    '& .token.function, & .token.class-name': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenFunction,
    },
    '& .token.regex, & .token.important': {
      color: theme.palette.lexicalEditor.codeHighlight.tokenVariable,
    },
    '& .token.important, & .token.bold': { fontWeight: 'bold' },
    '& .token.italic': { fontStyle: 'italic' },
  },
}));

const MESSAGE_CLASSES = "px-4 py-6 text-[13px] text-dim italic";

interface SandboxFileViewerProps {
  conversationId: string;
  path: string;
  onClose: () => void;
}

export const SandboxFileViewer = ({ conversationId, path, onClose }: SandboxFileViewerProps) => {
  const classes = useStyles(styles);
  const [loadFile] = useLazyQuery(SandboxFileQuery, { fetchPolicy: 'network-only' });
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'ready'; running: boolean; content: string; truncated: boolean; binary: boolean; size: number }
  >({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    loadFile({ variables: { conversationId, path } })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) { setState({ status: 'error', message: error.message }); return; }
        const f = data?.researchSandboxFile;
        if (!f) { setState({ status: 'error', message: 'No response from server' }); return; }
        setState({ status: 'ready', running: f.running, content: f.content, truncated: f.truncated, binary: f.binary, size: f.size });
      })
      .catch((e: Error) => { if (!cancelled) setState({ status: 'error', message: e.message }); });
    return () => { cancelled = true; };
  }, [loadFile, conversationId, path]);

  useEffect(() => {
    // Capture phase + preventDefault: claim this Escape so outer surfaces
    // (fullscreen chat's exit handler) don't also close on the same press.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const highlighted = useMemo(() => {
    if (state.status !== 'ready' || state.binary || !state.content) return null;
    return highlightFile(path, state.content);
  }, [state, path]);

  let body: React.ReactNode;
  if (state.status === 'loading') {
    body = <Loading />;
  } else if (state.status === 'error') {
    body = <div className={MESSAGE_CLASSES}>Couldn’t read this file: {state.message}</div>;
  } else if (!state.running) {
    body = <div className={MESSAGE_CLASSES}>The sandbox isn’t running. Send a message to start it, then open files here.</div>;
  } else if (state.binary) {
    body = <div className={MESSAGE_CLASSES}>This looks like a binary file and can’t be shown as text.</div>;
  } else if (state.content.length === 0) {
    body = <div className={MESSAGE_CLASSES}>This file is empty.</div>;
  } else if (highlighted?.html != null) {
    body = <pre className={classNames("font-research-mono", classes.pre)}><code dangerouslySetInnerHTML={{ __html: highlighted.html }} /></pre>;
  } else {
    body = <pre className={classNames("font-research-mono", classes.pre)}>{state.content}</pre>;
  }

  const showTruncated = state.status === 'ready' && state.truncated;

  return (
    <div className="absolute inset-0 z-5 flex flex-col bg-research-canvas font-research-sans">
      <div className="flex min-h-5 flex-none items-center gap-2 border-b border-research-warm/8 px-2.5 py-2 font-research-mono text-[11px] text-dim select-none">
        <span className={classNames(
          "min-w-0 truncate text-left text-primary",
          // truncate the front of a long path, keep the filename
          "[direction:rtl]",
        )} title={path}>{basename(path)}</span>
        {state.status === 'ready' && state.running && !state.binary
          ? <span className="flex-none text-research-warm/40">{formatBytes(state.size)}</span>
          : null}
        <span className="flex-1" />
        <button
          type="button"
          className="flex size-[22px] flex-none cursor-pointer items-center justify-center rounded-[6px] border-none bg-transparent p-0 text-dim hover:bg-research-warm/6 hover:text-primary"
          onClick={onClose}
          title="Close (Esc)"
          aria-label="Close file viewer"
        >
          <ForumIcon icon="Close" className="[--icon-size:14px]" />
        </button>
      </div>
      {showTruncated ? (
        <div className="flex-none border-b border-research-warm/6 bg-research-warm/5 px-3 py-[5px] font-research-mono text-[11px] text-dim">Showing the first 512 KB of a larger file.</div>
      ) : null}
      <div className={classNames(RESEARCH_SCROLLBARS_CLASSES, "min-h-0 flex-1 overflow-auto")}>{body}</div>
    </div>
  );
};
