"use client";
import React, { useCallback } from 'react';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import ForumIcon from '@/components/common/ForumIcon';

export default function IframeWidgetClearComponent({ nodeKey }: { nodeKey: NodeKey }) {
  const [editor] = useLexicalComposerContext();
  const isEditable = useLexicalEditable();

  const remove = useCallback(() => {
    editor.update(() => {
      $getNodeByKey(nodeKey)?.remove();
    });
  }, [editor, nodeKey]);

  return (
    <div className="mx-0 my-1 flex items-center gap-2 font-sans text-[12px] leading-4 text-grey-500 select-none before:flex-1 before:border-0 before:border-t before:border-dashed before:border-grey-400 after:flex-1 after:border-0 after:border-t after:border-dashed after:border-grey-400">
      <span>Text below starts under the widget</span>
      {isEditable && (
        <button type="button" className="flex cursor-pointer border-none bg-transparent p-0 text-inherit hover:text-grey-800" onClick={remove} title="Remove" aria-label="Remove">
          <ForumIcon icon="Close" className="[--icon-size:14px]" />
        </button>
      )}
    </div>
  );
}
