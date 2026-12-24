import {
  $applyNodeReplacement,
  DecoratorNode,
  type DOMConversionMap,
  type DOMExportOutput,
  type LexicalNode,
  type SerializedLexicalNode,
} from 'lexical';
import React from 'react';
import { IFRAME_WIDGET_CLEAR_CLASS } from '@/lib/lexical/iframeWidgetLayout';
import { lazyDecorator } from '@/components/lexical/nodes/lazyDecorator';

const IframeWidgetClearComponent = lazyDecorator(
  typeof window === 'undefined' ? null : () => import('./IframeWidgetClearComponent').then((m) => ({ default: m.IframeWidgetClearComponent })),
);

/**
 * An empty block that makes whatever follows it start below a floated widget,
 * rather than beside it. It's the alternative to pressing Enter until the
 * text clears the widget, which only works at one window width. Readers
 * don't see it; the editor shows it as a labelled line.
 */
export class IframeWidgetClearNode extends DecoratorNode<React.ReactElement> {
  static getType(): string {
    return 'iframe-widget-clear';
  }

  static clone(node: IframeWidgetClearNode): IframeWidgetClearNode {
    return new IframeWidgetClearNode(node.__key);
  }

  static importJSON(serializedNode: SerializedLexicalNode): IframeWidgetClearNode {
    return $createIframeWidgetClearNode().updateFromJSON(serializedNode);
  }

  static importDOM(): DOMConversionMap | null {
    return {
      div: (domNode: HTMLElement) => {
        if (!domNode.classList.contains(IFRAME_WIDGET_CLEAR_CLASS)) {
          return null;
        }
        return {
          conversion: () => ({ node: $createIframeWidgetClearNode() }),
          priority: 2,
        };
      },
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('div');
    element.className = IFRAME_WIDGET_CLEAR_CLASS;
    return { element };
  }

  createDOM(): HTMLElement {
    const element = document.createElement('div');
    element.className = IFRAME_WIDGET_CLEAR_CLASS;
    return element;
  }

  updateDOM(): false {
    return false;
  }

  isInline(): false {
    return false;
  }

  getTextContent(): string {
    return '';
  }

  decorate(): React.ReactElement {
    return <IframeWidgetClearComponent nodeKey={this.__key} />;
  }
}

export function $createIframeWidgetClearNode(): IframeWidgetClearNode {
  return $applyNodeReplacement(new IframeWidgetClearNode());
}

export function $isIframeWidgetClearNode(node: LexicalNode | null | undefined): node is IframeWidgetClearNode {
  return node instanceof IframeWidgetClearNode;
}
