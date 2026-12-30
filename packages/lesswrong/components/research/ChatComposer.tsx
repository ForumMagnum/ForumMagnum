'use client';

import React, { useCallback, useRef } from 'react';
import classNames from 'classnames';
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import { $getRoot, type LexicalEditor } from 'lexical';
import { $generateHtmlFromNodes } from '@lexical/html';
import { EditorRefPlugin } from '@lexical/react/LexicalEditorRefPlugin';
import { useFormSubmitOnCmdEnter } from '@/components/hooks/useFormSubmitOnCmdEnter';
import ForumIcon from '@/components/common/ForumIcon';
import LexicalEditorRoot from '@/components/editor/LexicalEditor';
import { chatComposerNodes } from './lexical/chatComposerNodes';
import { MentionTypeaheadPlugin } from './lexical/MentionTypeaheadPlugin';

interface ChatComposerProps {
  projectId: string;
  placeholder?: string;
  disabled?: boolean;
  onSubmit: (promptHtml: string) => Promise<void> | void;
  extraActions?: React.ReactNode;
}

const ChatComposer = ({
  projectId,
  placeholder = 'Reply… (⌘↵ to send)',
  disabled = false,
  onSubmit,
  extraActions,
}: ChatComposerProps) => {
  const editorRef = useRef<LexicalEditor | null>(null);

  const handleSend = useCallback(async () => {
    if (disabled) return;
    const editor = editorRef.current;
    if (!editor) return;
    let promptHtml = '';
    let isEmpty = true;
    editor.read(() => {
      isEmpty = $getRoot().getTextContent().trim().length === 0;
      if (!isEmpty) promptHtml = $generateHtmlFromNodes(editor, null);
    });
    if (isEmpty) return;
    try {
      await onSubmit(promptHtml);
    } catch {
      return;
    }
    editor.update(() => {
      $getRoot().clear();
    });
  }, [disabled, onSubmit]);

  const rootRef = useFormSubmitOnCmdEnter<HTMLDivElement>(handleSend);

  return (
    <div className="flex items-end gap-2 border-t border-research-warm/7 pt-2.5" ref={rootRef}>
      {/* The extra global class opts this nested editor out of the
          researchDocument content styles (full-height reading column), which
          otherwise match any descendant contenteditable of the document
          editor — see ContentStylesValues.ts. */}
      <div className={classNames(
        "research-chat-composer box-border min-h-[34px] min-w-0 flex-1 cursor-text rounded-[8px] border border-research-warm/12 bg-research-input-background px-3 py-[7px] font-research-sans text-[14px] leading-[1.45] text-primary transition-[border-color,box-shadow] duration-120 ease-standard [corner-shape:squircle] focus-within:border-primary-main! hover:border-research-warm/20 [&_[contenteditable='true']]:max-h-40 [&_[contenteditable='true']]:min-h-5 [&_[contenteditable='true']]:overflow-y-auto [&_[contenteditable='true']]:outline-none",
        safeForDarkMode("focus-within:shadow-[0_0_0_3px_rgba(95,155,101,0.12)]"),
        disabled && "pointer-events-none opacity-60",
      )}>
        <LexicalEditorRoot
          data=""
          placeholder={placeholder}
          // No collectionName / documentId → collaboration is skipped
          // (see `shouldEnableCollaboration` in LexicalEditorRoot).
          extraNodes={chatComposerNodes}
          disableComponentPicker
          disableMentions
          commentEditor
        >
          <EditorRefPlugin editorRef={editorRef} />
          <MentionTypeaheadPlugin projectId={projectId} />
        </LexicalEditorRoot>
      </div>
      <div className="flex items-center gap-1.5 pb-1">
        {extraActions}
        <button
          type="button"
          className="flex size-[26px] flex-none cursor-pointer items-center justify-center rounded-full border-none bg-primary-main p-0 text-primary-contrast-text transition-[background-color,opacity] duration-120 ease-standard hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
          onClick={handleSend}
          disabled={disabled}
          title="Send (⌘↵)"
          aria-label="Send"
        >
          <ForumIcon icon="ArrowRightOutline" className="[--icon-size:14px]" />
        </button>
      </div>
    </div>
  );
};

export default ChatComposer;
