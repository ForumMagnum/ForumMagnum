'use client';

import React, { type JSX } from 'react';
import { $getRoot, $getSelection, PASTE_TAG, type LexicalEditor } from 'lexical';
import { $generateNodesFromDOM } from '@lexical/html';
import { $insertGeneratedNodes } from '@lexical/clipboard';
import LWDialog from '@/components/common/LWDialog';
import { DialogTitle } from '@/components/widgets/DialogTitle';
import { DialogContent } from '@/components/widgets/DialogContent';
import { getMarkdownItForAgentPosts } from '@/lib/utils/markdownItPlugins';
import { sanitize } from '@/lib/utils/sanitize';
import { randomId } from '@/lib/random';

/**
 * Render markdown to HTML using the same markdown-it configuration as the
 * agent write path, which emits math as `math-tex` spans so that it imports
 * as editable MathNodes rather than as literal `$...$` text.
 */
function markdownToHtml(markdown: string): string {
  return sanitize(getMarkdownItForAgentPosts().render(markdown, { docId: randomId() }));
}

/**
 * Insert markdown at the editor's current selection by converting it to HTML
 * and importing that the same way the rich-text paste handler imports pasted
 * HTML. This doesn't dispatch PASTE_COMMAND with a synthetic ClipboardEvent,
 * because Firefox ignores the `clipboardData` passed to the ClipboardEvent
 * constructor, so the paste handler would see an empty clipboard.
 */
function insertMarkdownIntoEditor(editor: LexicalEditor, markdown: string) {
  const dom = new DOMParser().parseFromString(markdownToHtml(markdown), 'text/html');
  editor.update(() => {
    const nodes = $generateNodesFromDOM(editor, dom);
    // If the selection got lost while the dialog was open, fall back to the
    // end of the document.
    const selection = $getSelection() ?? $getRoot().selectEnd();
    $insertGeneratedNodes(editor, nodes, selection);
  }, { tag: PASTE_TAG });
  editor.focus();
}

export function PasteMarkdownDialog({ activeEditor, onClose }: {
  activeEditor: LexicalEditor;
  onClose: () => void;
}): JSX.Element {
  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const markdown = event.clipboardData.getData('text/plain');
    if (!markdown.trim()) return;
    event.preventDefault();
    onClose();
    insertMarkdownIntoEditor(activeEditor, markdown);
  };

  return (
    <LWDialog open={true} onClose={onClose} maxWidth={false} paperClassName="w-[500px] max-w-[90vw]">
      <DialogTitle>Paste as Markdown</DialogTitle>
      <DialogContent>
        <div className="mb-2 text-[13px] text-dim">
          Paste markdown below. It will be converted and inserted into your document.
        </div>
        <textarea
          autoFocus
          className="box-border min-h-40 w-full resize-y rounded-[4px] border border-grey-alpha/20 bg-panel-default p-2 font-mono text-[13px] text-normal focus:border-primary-main focus:outline-none"
          onPaste={handlePaste}
          placeholder="Paste markdown here"
          aria-label="Markdown to paste"
          data-test-id="paste-markdown-textarea"
        />
      </DialogContent>
    </LWDialog>
  );
}
