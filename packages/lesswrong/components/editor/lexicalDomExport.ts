import {
  $getNodeByKey,
  isHTMLElement,
  type DOMExportOutput,
  type DOMExportOutputMap,
  type LexicalEditor,
  type LexicalNode,
  TextNode,
} from 'lexical';
import { TableCellNode } from '@lexical/table';
import { CodeHighlightNode, CodeNode } from '@lexical/code';
import PlaygroundEditorTheme from '../lexical/themes/PlaygroundEditorTheme';

function wrapNodeWith(node: HTMLElement | Text, tag: string): HTMLElement {
  const wrapper = document.createElement(tag);
  wrapper.appendChild(node);
  return wrapper;
}

/**
 * Whether default whitespace collapsing would change a text node's content,
 * either when the exported HTML is displayed or when it's imported again.
 *
 * A single space at the start or end of the text is safe if there is other
 * text on the far side of it. When part of a text node is being copied, `node`
 * is a clone with just that part, and its siblings may not be included.
 */
function $needsPreservedWhitespace(node: TextNode): boolean {
  const text = node.getTextContent();
  if (/[\t\r\n]| {2}/.test(text)) return true;

  const isPartialCopy = $getNodeByKey(node.getKey()) !== node;
  const textBefore = isPartialCopy ? '' : node.getPreviousSibling()?.getTextContent() ?? '';
  const textAfter = isPartialCopy ? '' : node.getNextSibling()?.getTextContent() ?? '';
  return (text.startsWith(' ') && !/\S$/.test(textBefore))
    || (text.endsWith(' ') && !/^\S/.test(textAfter));
}

function getTextTransform(node: TextNode): string {
  if (node.hasFormat('lowercase')) return 'lowercase';
  if (node.hasFormat('uppercase')) return 'uppercase';
  if (node.hasFormat('capitalize')) return 'capitalize';
  return '';
}

function $exportStyledText(node: TextNode): HTMLElement | Text {
  const span = document.createElement('span');
  span.style.cssText = node.getStyle();
  if ($needsPreservedWhitespace(node)) {
    span.style.whiteSpace = 'pre-wrap';
  }
  const textTransform = getTextTransform(node);
  if (textTransform) {
    span.style.textTransform = textTransform;
  }

  const text = node.getTextContent();
  if (!span.style.cssText) {
    return document.createTextNode(text);
  }
  span.textContent = text;
  return span;
}

/**
 * Custom TextNode export that produces non-redundant HTML.
 *
 * Lexical's built-in TextNode.exportDOM calls createDOM (which renders
 * <strong>/<em> based on getElementInnerTag) and then wraps the result
 * with <b>/<i>/<s>/<u>.  This causes doubled markup (e.g.
 * <b><strong>text</strong></b>) which downstream consumers like Turndown
 * convert into doubled Markdown markers (****text****).
 *
 * This override builds the export HTML from scratch, wrapping the text with
 * exactly one semantic element per active format. The text only gets a <span>
 * if it has styles, or whitespace that needs `white-space: pre-wrap`; Lexical
 * puts that on all text by default, which adds up in page size.
 */
function exportTextNode(_editor: LexicalEditor, target: LexicalNode): DOMExportOutput {
  if (!(target instanceof TextNode)) {
    return { element: null };
  }

  let element = $exportStyledText(target);
  if (target.hasFormat('code')) {
    element = wrapNodeWith(element, 'code');
  }
  if (target.hasFormat('highlight')) {
    element = wrapNodeWith(element, 'mark');
  }
  // Use <b> and <i> rather than <strong> and <em> for clipboard
  // compatibility with external paste targets (Google Docs, Word, etc.)
  if (target.hasFormat('bold')) {
    element = wrapNodeWith(element, 'b');
  }
  if (target.hasFormat('italic')) {
    element = wrapNodeWith(element, 'i');
  }
  if (target.hasFormat('strikethrough')) {
    element = wrapNodeWith(element, 's');
  }
  if (target.hasFormat('subscript')) {
    element = wrapNodeWith(element, 'sub');
  }
  if (target.hasFormat('superscript')) {
    element = wrapNodeWith(element, 'sup');
  }

  return { element };
}

function getCodeHighlightClassName(highlightType: string | null | undefined) {
  if (!highlightType) {
    return undefined;
  }
  return PlaygroundEditorTheme.codeHighlight?.[highlightType];
}

function exportCodeHighlightNode(_editor: LexicalEditor, target: LexicalNode): DOMExportOutput {
  if (!(target instanceof CodeHighlightNode)) {
    return { element: null };
  }
  const text = target.getTextContent();
  const highlightType = target.getHighlightType();
  const className = getCodeHighlightClassName(highlightType);
  if (!className) {
    return { element: document.createTextNode(text) };
  }
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return { element: span };
}

function exportTableCellNode(editor: LexicalEditor, target: LexicalNode): DOMExportOutput {
  if (!(target instanceof TableCellNode)) {
    return { element: null };
  }
  const output = target.exportDOM(editor);
  if (output.element && 'style' in output.element) {
    output.element.style = '';
  }
  return output;
}

function formatCodeGutter(lineCount: number) {
  const lines = Array.from({ length: lineCount }, (_, index) => String(index + 1));
  return lines.join('\n');
}

function exportCodeNode(editor: LexicalEditor, target: LexicalNode): DOMExportOutput {
  if (!(target instanceof CodeNode)) {
    return { element: null };
  }
  const output = target.exportDOM(editor);
  if (isHTMLElement(output.element)) {
    const textContent = target.getTextContent();
    const lines = textContent.split('\n');
    const lastLineIndex = lines.length - 1;
    // Avoid an extra gutter line when the code ends with a single trailing newline, which is itself stripped from the exported html.
    // Otherwise, we get the appearance of an empty newline at the end of the codeblock, but also a vertical scrollbar.
    const trailingLineCountAdjustment = lines[lastLineIndex] === '' ? 1 : 0;
    const adjustedLineCount = Math.max(1, lines.length - trailingLineCountAdjustment);
    const lineCount = adjustedLineCount;
    output.element.setAttribute('data-gutter', formatCodeGutter(lineCount));
    // Set the digit count so CSS can compute gutter width dynamically.
    const digitCount = String(lineCount).length;
    if (digitCount > 1) {
      output.element.style.setProperty('--gutter-chars', String(digitCount));
    }
  }
  return output;
}

/**
 * Build a DOMExportOutputMap with the TextNode export override.
 * Callers can extend the returned map with additional entries.
 */
function buildTextNodeExportMap(): DOMExportOutputMap {
  const map: DOMExportOutputMap = new Map();
  map.set(TextNode, exportTextNode);
  return map;
}

/**
 * The export overrides for HTML that is saved as a document's contents. Every
 * editor that generates it needs these, so that the same document is saved as
 * the same HTML.
 */
function buildEditorExportMap(): DOMExportOutputMap {
  const map = buildTextNodeExportMap();
  map.set(TableCellNode, exportTableCellNode);
  map.set(CodeNode, exportCodeNode);
  map.set(CodeHighlightNode, exportCodeHighlightNode);
  return map;
}

export { buildTextNodeExportMap, buildEditorExportMap };
