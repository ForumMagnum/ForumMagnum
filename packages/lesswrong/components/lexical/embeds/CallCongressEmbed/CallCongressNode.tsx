import type {
  DOMConversionMap,
  DOMExportOutput,
  EditorConfig,
  ElementFormatType,
  LexicalEditor,
  LexicalNode,
  NodeKey,
} from 'lexical';
import React, { type JSX } from 'react';

import { BlockWithAlignableContentsWrapper } from '../../nodes/BlockWithAlignableContentsWrapper';
import {
  DecoratorBlockNode,
  SerializedDecoratorBlockNode,
} from '@lexical/react/LexicalDecoratorBlockNode';
import {
  CALLCONGRESS_EMBED_ALLOW,
  CALLCONGRESS_EMBED_TITLE,
  CALLCONGRESS_EMBED_URL,
  CallCongressFrame,
} from './CallCongressFrame';

export class CallCongressNode extends DecoratorBlockNode {
  static getType(): string {
    return 'callcongress';
  }

  static clone(node: CallCongressNode): CallCongressNode {
    return new CallCongressNode(node.__format, node.__key);
  }

  static importJSON(serializedNode: SerializedDecoratorBlockNode): CallCongressNode {
    return $createCallCongressNode().updateFromJSON(serializedNode);
  }

  constructor(format?: ElementFormatType, key?: NodeKey) {
    super(format, key);
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('div');
    element.className = 'callcongress-preview';

    const iframe = document.createElement('iframe');
    iframe.setAttribute('src', CALLCONGRESS_EMBED_URL);
    iframe.setAttribute('title', CALLCONGRESS_EMBED_TITLE);
    iframe.setAttribute('allow', CALLCONGRESS_EMBED_ALLOW);
    element.appendChild(iframe);
    return {element};
  }

  static importDOM(): DOMConversionMap | null {
    return {
      div: (domNode: HTMLElement) => {
        if (!domNode.classList.contains('callcongress-preview')) {
          return null;
        }
        return {
          conversion: () => ({node: $createCallCongressNode()}),
          priority: 1,
        };
      },
    };
  }

  updateDOM(): false {
    return false;
  }

  getTextContent(): string {
    return CALLCONGRESS_EMBED_URL;
  }

  decorate(_editor: LexicalEditor, config: EditorConfig): JSX.Element {
    const embedBlockTheme = config.theme.embedBlock || {};
    const className = {
      base: embedBlockTheme.base || '',
      focus: embedBlockTheme.focus || '',
    };
    return (
      <BlockWithAlignableContentsWrapper
        className={className}
        format={this.__format}
        nodeKey={this.getKey()}>
        <CallCongressFrame />
      </BlockWithAlignableContentsWrapper>
    );
  }
}

export function $createCallCongressNode(): CallCongressNode {
  return new CallCongressNode();
}

export function $isCallCongressNode(
  node: CallCongressNode | LexicalNode | null | undefined,
): node is CallCongressNode {
  return node instanceof CallCongressNode;
}
