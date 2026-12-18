'use client';
import { type JSX } from 'react';

import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {$insertNodeToNearestRoot} from '@lexical/utils';
import {COMMAND_PRIORITY_EDITOR, createCommand, LexicalCommand} from 'lexical';
import {useEffect} from 'react';

import {$createCallCongressNode, CallCongressNode} from './CallCongressNode';

export const INSERT_CALLCONGRESS_COMMAND: LexicalCommand<void> = createCommand(
  'INSERT_CALLCONGRESS_COMMAND',
);

export default function CallCongressPlugin(): JSX.Element | null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    if (!editor.hasNodes([CallCongressNode])) {
      throw new Error(
        'CallCongressPlugin: CallCongressNode not registered on editor',
      );
    }

    return editor.registerCommand<void>(
      INSERT_CALLCONGRESS_COMMAND,
      () => {
        $insertNodeToNearestRoot($createCallCongressNode());
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );
  }, [editor]);

  return null;
}
