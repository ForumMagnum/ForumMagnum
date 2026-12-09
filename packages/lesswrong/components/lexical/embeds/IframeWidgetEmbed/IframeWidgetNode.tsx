import type {
  DOMConversionMap,
  DOMConversionOutput,
  DOMExportOutput,
  EditorConfig,
  LexicalEditor,
  LexicalNode,
  LexicalUpdateJSON,
  NodeKey,
  Spread,
} from 'lexical';
import {$createTextNode, $isRootNode} from 'lexical';
import { randomId } from '@/lib/random';
import {
  CURRENT_IFRAME_WIDGET_API_VERSION,
  DEFAULT_IFRAME_WIDGET_LAYOUT,
  IFRAME_WIDGET_FULL_WIDTH,
  IFRAME_WIDGET_SIDE_ATTRIBUTE,
  IFRAME_WIDGET_WIDTH_ATTRIBUTE,
  LEGACY_IFRAME_WIDGET_API_VERSION,
  getIframeWidgetApiVersionFromAttributes,
  getIframeWidgetHtmlAttributes,
  getIframeWidgetLayoutFromAttributes,
  isFloatWidth,
  parseIframeWidgetSide,
  parseIframeWidgetWidth,
  type IframeWidgetLayout,
  type IframeWidgetSide,
  type IframeWidgetWidth,
} from '@/lib/lexical/iframeWidgetLayout';

import {CodeNode, SerializedCodeNode} from '@lexical/code';

const DEFAULT_HEIGHT = 400;

export type SerializedIframeWidgetNode = Spread<
  {
    widgetId?: string | null
    apiVersion?: number
    width?: IframeWidgetWidth
    side?: IframeWidgetSide
  },
  SerializedCodeNode
>;

function $convertIframeWidgetElement(
  domNode: HTMLElement,
): DOMConversionOutput | null {
  const iframe = domNode.tagName === 'IFRAME' ? domNode : domNode.querySelector('iframe');
  if (!iframe) {
    return null;
  }
  const htmlCode = iframe.getAttribute('srcdoc');
  if (!htmlCode) {
    return null;
  }
  if (!iframe.hasAttribute('data-lexical-iframe-widget')) {
    return null;
  }
  const widgetId = iframe.getAttribute('data-widget-id');
  const getAttribute = (name: string) => iframe.getAttribute(name);
  const node = $createIframeWidgetNode(widgetId ?? randomId(), getIframeWidgetApiVersionFromAttributes(getAttribute));
  node.setLayout(getIframeWidgetLayoutFromAttributes(getAttribute));
  node.append($createTextNode(htmlCode));
  return {node};
}

/**
 * Sets a widget's layout on its element in the editor, where the styles in
 * `iframeWidgetFloatStyles` read it from.
 */
export function setIframeWidgetLayoutAttributes(element: HTMLElement, layout: IframeWidgetLayout): void {
  if (isFloatWidth(layout.width)) {
    element.setAttribute(IFRAME_WIDGET_WIDTH_ATTRIBUTE, String(layout.width));
    element.setAttribute(IFRAME_WIDGET_SIDE_ATTRIBUTE, layout.side);
  } else {
    element.removeAttribute(IFRAME_WIDGET_WIDTH_ATTRIBUTE);
    element.removeAttribute(IFRAME_WIDGET_SIDE_ATTRIBUTE);
  }
}

export class IframeWidgetNode extends CodeNode {
  __widgetId: string | null;
  __apiVersion: number;
  __width: IframeWidgetWidth;
  __side: IframeWidgetSide;

  static getType(): string {
    return 'iframe-widget';
  }

  static clone(node: IframeWidgetNode): IframeWidgetNode {
    return new IframeWidgetNode(node.__language, node.__key, node.__widgetId);
  }

  constructor(language?: string | null, key?: NodeKey, widgetId?: string | null) {
    super(language ?? 'html', key);
    this.__widgetId = widgetId ?? null;
    this.__apiVersion = LEGACY_IFRAME_WIDGET_API_VERSION;
    this.__width = DEFAULT_IFRAME_WIDGET_LAYOUT.width;
    this.__side = DEFAULT_IFRAME_WIDGET_LAYOUT.side;
  }

  afterCloneFrom(prevNode: this): void {
    super.afterCloneFrom(prevNode);
    this.__apiVersion = prevNode.__apiVersion;
    this.__width = prevNode.__width;
    this.__side = prevNode.__side;
  }

  collapseAtStart(): boolean {
    return false;
  }

  createDOM(config: EditorConfig): HTMLElement {
    const element = super.createDOM(config);
    element.classList.add('iframe-widget-code');
    if (this.__widgetId) {
      element.setAttribute('data-widget-id', this.__widgetId);
    }
    setIframeWidgetLayoutAttributes(element, { width: this.__width, side: this.__side });
    return element;
  }

  updateDOM(prevNode: this, dom: HTMLElement, config: EditorConfig): boolean {
    const needsReplacement = super.updateDOM(prevNode, dom, config);
    if (prevNode.__width !== this.__width || prevNode.__side !== this.__side) {
      setIframeWidgetLayoutAttributes(dom, { width: this.__width, side: this.__side });
    }
    return needsReplacement;
  }

  exportDOM(editor: LexicalEditor): DOMExportOutput {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('data-lexical-iframe-widget', 'true');
    if (this.__widgetId) {
      iframe.setAttribute('data-widget-id', this.__widgetId);
    }
    const htmlAttributes = getIframeWidgetHtmlAttributes(this.getPublishedLayout(), this.__apiVersion);
    for (const [name, value] of Object.entries(htmlAttributes)) {
      iframe.setAttribute(name, value);
    }
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('title', 'Embedded widget');
    iframe.setAttribute('style', `width: 100%; height: ${DEFAULT_HEIGHT}px; border: 1px solid #ccc; border-radius: 4px;`);
    // Keep srcdoc as the last attribute to simplify markdown post-processing.
    iframe.setAttribute('srcdoc', this.getTextContent());
    return {element: iframe};
  }

  static importDOM(): DOMConversionMap | null {
    return {
      iframe: (domNode: HTMLElement) => {
        if (!domNode.hasAttribute('data-lexical-iframe-widget')) {
          return null;
        }
        return {
          conversion: $convertIframeWidgetElement,
          priority: 2,
        };
      },
    };
  }

  static importJSON(serializedNode: SerializedIframeWidgetNode): IframeWidgetNode {
    const node = $createIframeWidgetNode(serializedNode.widgetId ?? null, LEGACY_IFRAME_WIDGET_API_VERSION);
    return node.updateFromJSON(serializedNode);
  }

  updateFromJSON(serializedNode: LexicalUpdateJSON<SerializedIframeWidgetNode>): this {
    const updated = super.updateFromJSON(serializedNode);
    if (serializedNode.widgetId !== undefined) {
      updated.__widgetId = serializedNode.widgetId ?? null;
    }
    if (serializedNode.apiVersion !== undefined) {
      updated.__apiVersion = serializedNode.apiVersion;
    }
    if (serializedNode.width !== undefined) {
      updated.__width = parseIframeWidgetWidth(String(serializedNode.width)) ?? DEFAULT_IFRAME_WIDGET_LAYOUT.width;
    }
    if (serializedNode.side !== undefined) {
      updated.__side = parseIframeWidgetSide(serializedNode.side) ?? DEFAULT_IFRAME_WIDGET_LAYOUT.side;
    }
    return updated;
  }

  exportJSON(): SerializedIframeWidgetNode {
    return {
      ...super.exportJSON(),
      widgetId: this.__widgetId,
      apiVersion: this.__apiVersion,
      width: this.__width,
      side: this.__side,
    };
  }

  getWidgetId(): string | null {
    return this.__widgetId;
  }

  setWidgetId(widgetId: string): void {
    const writable = this.getWritable();
    writable.__widgetId = widgetId;
  }

  ensureWidgetId(): string {
    const writable = this.getWritable();
    if (!writable.__widgetId) {
      writable.__widgetId = randomId();
    }
    return writable.__widgetId;
  }

  getApiVersion(): number {
    return this.getLatest().__apiVersion;
  }

  setApiVersion(apiVersion: number): this {
    const writable = this.getWritable();
    writable.__apiVersion = apiVersion;
    return writable;
  }

  getLayout(): IframeWidgetLayout {
    const latest = this.getLatest();
    return { width: latest.__width, side: latest.__side };
  }

  setLayout(layout: IframeWidgetLayout): this {
    const writable = this.getWritable();
    writable.__width = layout.width;
    writable.__side = layout.side;
    return writable;
  }

  /**
   * Only a widget at the top level of the document can be floated. One inside
   * another block (a collapsible section, say) fills that block's width,
   * whatever its stored layout.
   */
  canBeFloated(): boolean {
    return $isRootNode(this.getParent());
  }

  getPublishedLayout(): IframeWidgetLayout {
    const layout = this.getLayout();
    return this.canBeFloated() ? layout : { ...layout, width: IFRAME_WIDGET_FULL_WIDTH };
  }
}

export function $createIframeWidgetNode(
  widgetId?: string | null,
  apiVersion: number = CURRENT_IFRAME_WIDGET_API_VERSION,
): IframeWidgetNode {
  return new IframeWidgetNode('html', undefined, widgetId ?? null).setApiVersion(apiVersion);
}

export function $isIframeWidgetNode(
  node: IframeWidgetNode | LexicalNode | null | undefined,
): node is IframeWidgetNode {
  return node instanceof IframeWidgetNode;
}
