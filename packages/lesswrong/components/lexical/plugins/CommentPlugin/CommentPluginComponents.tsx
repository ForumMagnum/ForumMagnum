import React, { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import type { EditorState, LexicalCommand, LexicalEditor } from 'lexical';
import { CLEAR_EDITOR_COMMAND, COMMAND_PRIORITY_NORMAL, KEY_ENTER_COMMAND, KEY_ESCAPE_COMMAND, createCommand } from 'lexical';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { PlainTextPlugin } from '@lexical/react/LexicalPlainTextPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { AutoFocusPlugin } from '@lexical/react/LexicalAutoFocusPlugin';
import { ClearEditorPlugin } from '@lexical/react/LexicalClearEditorPlugin';
import { EditorRefPlugin } from '@lexical/react/LexicalEditorRefPlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { $isRootTextContentEmpty, $rootTextContent } from '@lexical/text';
import { createComment, type Comment, type Thread } from '../../commenting';
import { ACCEPT_SUGGESTION_COMMAND, REJECT_SUGGESTION_COMMAND } from '@/components/editor/lexicalPlugins/suggestedEdits/Commands';
import { useCollabAuthorName } from '../../commenting/CommentStoreContext';
import { useCurrentCollaboratorId, useCollaboratorIdentity, useCanRejectSuggestion } from '../../collaboration';
import { accessLevelCan } from '@/lib/collections/posts/collabEditingPermissions';
import CommentEditorTheme from '../../themes/CommentEditorTheme';
import ContentEditable from '../../ui/ContentEditable';
import Button from '../../ui/Button';
import { SendIcon } from '../../icons/SendIcon';
import ForumIcon from '@/components/common/ForumIcon';

const SUGGESTION_ACTION_BUTTON_CLASSES = "size-4 cursor-pointer bg-transparent p-0";

function EscapeHandlerPlugin({
  onEscape,
}: {
  onEscape: (e: KeyboardEvent) => boolean;
}): null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      (event: KeyboardEvent) => {
        return onEscape(event);
      },
      COMMAND_PRIORITY_NORMAL,
    );
  }, [editor, onEscape]);

  return null;
}

function EnterSubmitPlugin({
  onEnterSubmit,
}: {
  onEnterSubmit: () => void;
}): null {
  const [editor] = useLexicalComposerContext();
  const onEnterSubmitRef = useRef(onEnterSubmit);

  useEffect(() => {
    onEnterSubmitRef.current = onEnterSubmit;
  }, [onEnterSubmit]);

  useEffect(() => {
    return editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event: KeyboardEvent | null) => {
        if (event === null || !(event.metaKey || event.ctrlKey)) {
          return false;
        }
        event.preventDefault();
        onEnterSubmitRef.current();
        return true;
      },
      COMMAND_PRIORITY_NORMAL,
    );
  }, [editor]);

  return null;
}

const commentEditorInitialConfig = {
  namespace: 'Commenting',
  nodes: [] as const,
  onError: (error: Error) => {
    throw error;
  },
  theme: CommentEditorTheme,
};

export function PlainTextEditor({
  className,
  autoFocus,
  onEscape,
  onChange,
  onEnterSubmit,
  editorRef,
  placeholder = 'Type a comment...',
}: {
  autoFocus?: boolean;
  className?: string;
  editorRef?: { current: null | LexicalEditor };
  onChange: (editorState: EditorState, editor: LexicalEditor) => void;
  onEnterSubmit: () => void;
  onEscape: (e: KeyboardEvent) => boolean;
  placeholder?: string;
}) {
  return (
    <LexicalComposer initialConfig={commentEditorInitialConfig}>
      <div className="relative m-2.5 rounded-[5px] [--lexical-comment-min-height:30px] [--lexical-comment-placeholder-left:9px] [--lexical-comment-placeholder-top:9px]">
        <PlainTextPlugin
          contentEditable={
            <ContentEditable placeholder={placeholder} className={className} variant="comment" />
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <OnChangePlugin onChange={onChange} />
        <HistoryPlugin />
        {autoFocus !== false && <AutoFocusPlugin />}
        <EscapeHandlerPlugin onEscape={onEscape} />
        <EnterSubmitPlugin onEnterSubmit={onEnterSubmit} />
        <ClearEditorPlugin />
        {editorRef !== undefined && <EditorRefPlugin editorRef={editorRef} />}
      </div>
    </LexicalComposer>
  );
}

export function useOnChange(
  setContent: (text: string) => void,
  setCanSubmit: (canSubmit: boolean) => void,
) {
  return useCallback(
    (editorState: EditorState, _editor: LexicalEditor) => {
      editorState.read(() => {
        setContent($rootTextContent());
        setCanSubmit(!$isRootTextContentEmpty(_editor.isComposing(), true));
      });
    },
    [setCanSubmit, setContent],
  );
}

export function CommentsComposer({
  submitAddComment,
  thread,
  placeholder,
}: {
  placeholder?: string;
  submitAddComment: (
    commentOrThread: Comment,
    isInlineComment: boolean,
    thread?: Thread,
  ) => void;
  thread?: Thread;
}) {
  const [content, setContent] = useState('');
  const [canSubmit, setCanSubmit] = useState(false);
  const editorRef = useRef<LexicalEditor>(null);
  const author = useCollabAuthorName();
  const authorId = useCurrentCollaboratorId();

  const onChange = useOnChange(setContent, setCanSubmit);

  const submitComment = () => {
    if (canSubmit) {
      submitAddComment(createComment(content, author, authorId), false, thread);
      const editor = editorRef.current;
      if (editor !== null) {
        editor.dispatchCommand(CLEAR_EDITOR_COMMAND, undefined);
      }
    }
  };

  return (
    <>
      <PlainTextEditor
        className="relative block min-h-5 rounded-[8px] border border-grey-alpha/14 bg-default pt-[9px] pr-2.5 pb-2.5 pl-[9px] text-[15px] caret-grey-900 before:float-right before:h-5 before:w-[30px]"
        autoFocus={false}
        onEscape={() => {
          return true;
        }}
        onChange={onChange}
        onEnterSubmit={submitComment}
        editorRef={editorRef}
        placeholder={placeholder}
      />
      <Button
        className="group/send-button absolute top-2 right-2.5 bg-transparent hover:hover:bg-transparent"
        onClick={submitComment}
        disabled={!canSubmit}>
        <SendIcon className="inline-block size-5 align-[-10px] opacity-50 transition-opacity duration-200 ease-linear group-hover/send-button:text-grey-alpha/85 group-hover/send-button:opacity-100 group-disabled/send-button:opacity-30 group-disabled/send-button:group-hover/send-button:opacity-30 group-disabled/send-button:group-hover/send-button:filter-none" />
      </Button>
    </>
  );
}

export function SuggestionStatusOrActions({
  status,
  suggestionAuthorId,
  onAccept,
  onReject,
}: {
  status: 'open' | 'accepted' | 'rejected' | 'archived';
  suggestionAuthorId: string | undefined;
  onAccept: () => void;
  onReject: () => void;
}): JSX.Element | null {
  const { accessLevel } = useCollaboratorIdentity();
  const canRejectSuggestion = useCanRejectSuggestion();

  if (status !== 'open') {
    return (
      <div className="mt-1.5 text-[12px] font-semibold text-grey-600">
        {status === 'accepted'
          ? 'Accepted'
          : status === 'rejected'
            ? 'Rejected'
            : 'Archived'}
      </div>
    );
  }

  const canAccept = accessLevelCan(accessLevel, "edit");
  const canReject = suggestionAuthorId ? canRejectSuggestion(suggestionAuthorId) : false;

  if (!canAccept && !canReject) {
    return null;
  }

  return (
    <div className="flex gap-1.5">
      {canAccept && (
        <button
          type="button"
          className={SUGGESTION_ACTION_BUTTON_CLASSES}
          onClick={onAccept}
          title="Accept suggestion"
        >
          <ForumIcon icon="Check" className="[--icon-size:16px]" />
        </button>
      )}
      {canReject && (
        <button
          type="button"
          className={SUGGESTION_ACTION_BUTTON_CLASSES}
          onClick={onReject}
          title="Reject suggestion"
        >
          <ForumIcon icon="Close" className="[--icon-size:16px]" />
        </button>
      )}
    </div>
  );
}

/** Returns the mark node ID for a thread (differs for suggestions vs comments). */
export function getThreadMarkId(thread: Thread): string {
  return thread.threadType === 'suggestion'
    ? (thread.markID ?? thread.id)
    : thread.id;
}

export function acceptSuggestionThread(editor: LexicalEditor, thread: Thread): void {
  editor.dispatchCommand(ACCEPT_SUGGESTION_COMMAND, getThreadMarkId(thread));
}

export function rejectSuggestionThread(editor: LexicalEditor, thread: Thread): void {
  editor.dispatchCommand(REJECT_SUGGESTION_COMMAND, getThreadMarkId(thread));
}

export interface ResolveThreadPayload {
  threadId: string;
  markId: string;
}

export const RESOLVE_THREAD_COMMAND: LexicalCommand<ResolveThreadPayload> = createCommand(
  'RESOLVE_THREAD_COMMAND',
);
