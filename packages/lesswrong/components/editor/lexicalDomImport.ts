import { $createCodeNode, $isCodeNode, CodeNode } from '@lexical/code';
import { buildImportMap, type DOMConversion, type DOMConversionMap, type LexicalNode } from 'lexical';

function $unwrapNestedCodeBlock(
  child: LexicalNode,
  parent: LexicalNode | null | undefined,
): LexicalNode | null {
  if (child.getType() !== CodeNode.getType() || !$isCodeNode(child)) {
    return child;
  }
  if ($isCodeNode(parent) && !parent.getLanguage()) {
    parent.setLanguage(child.getLanguage() ?? null);
  }
  return null;
}

const codeBlockConversion: DOMConversion = {
  conversion: (domNode) => ({
    node: $createCodeNode(domNode.getAttribute('data-language')),
    forChild: $unwrapNestedCodeBlock,
  }),
  priority: 1,
};

function isMultiLine(domNode: HTMLElement): boolean {
  return /\n/.test(domNode.textContent ?? '') || domNode.querySelector('br') !== null;
}

/**
 * The import overrides for every editor that imports HTML.
 *
 * Lexical makes a CodeNode for a <pre>, and also for a <code> that has multiple
 * lines. The usual HTML for a code block is a <code> inside a <pre>, which would
 * become a code block nested inside another code block. When these return null
 * from `forChild`, Lexical puts the inner element's contents in the outer one.
 */
export function buildEditorImportMap(): DOMConversionMap {
  return buildImportMap({
    pre: () => codeBlockConversion,
    code: (domNode) => isMultiLine(domNode) ? codeBlockConversion : null,
  });
}
