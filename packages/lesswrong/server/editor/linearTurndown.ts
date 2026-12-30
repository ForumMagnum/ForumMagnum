import type TurndownService from 'turndown';
import { ServerSafeNode } from '@/lib/domParser';

interface MarkdownBuffer {
  /** Pieces of output. The last one never ends with a newline. */
  parts: string[]
  /** Newlines that follow the last piece, and haven't been written yet. */
  trailingNewlines: number
}

const ROOT_TAG = 'x-markdown-root';

// The element lists from Turndown 4.0.2, which doesn't export them.
const TURNDOWN_BLOCK_TAGS = new Set([
  'ADDRESS', 'ARTICLE', 'ASIDE', 'AUDIO', 'BLOCKQUOTE', 'BODY', 'CANVAS',
  'CENTER', 'DD', 'DIR', 'DIV', 'DL', 'DT', 'FIELDSET', 'FIGCAPTION',
  'FIGURE', 'FOOTER', 'FORM', 'FRAMESET', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'HEADER', 'HGROUP', 'HR', 'HTML', 'ISINDEX', 'LI', 'MAIN', 'MENU', 'NAV',
  'NOFRAMES', 'NOSCRIPT', 'OL', 'OUTPUT', 'P', 'PRE', 'SECTION', 'TABLE',
  'TBODY', 'TD', 'TFOOT', 'TH', 'THEAD', 'TR', 'UL',
]);
const TURNDOWN_VOID_TAGS = [
  'AREA', 'BASE', 'BR', 'COL', 'COMMAND', 'EMBED', 'HR', 'IMG', 'INPUT',
  'KEYGEN', 'LINK', 'META', 'PARAM', 'SOURCE', 'TRACK', 'WBR',
];
const TURNDOWN_VOID_SELECTOR = TURNDOWN_VOID_TAGS.join(',').toLowerCase();

const isElement = (node: Node): node is HTMLElement => node.nodeType === ServerSafeNode.ELEMENT_NODE;
const isText = (node: Node): node is Text => node.nodeType === ServerSafeNode.TEXT_NODE;
const isTurndownBlock = (node: Node): boolean => TURNDOWN_BLOCK_TAGS.has(node.nodeName.toUpperCase());

function appendMarkdown(buffer: MarkdownBuffer, markdown: string) {
  let start = 0;
  while (start < markdown.length && markdown[start] === '\n') start++;
  const newlinesBefore = Math.min(2, Math.max(buffer.trailingNewlines, start));
  if (start === markdown.length) {
    buffer.trailingNewlines = newlinesBefore;
    return;
  }
  let end = markdown.length;
  while (markdown[end - 1] === '\n') end--;
  buffer.parts.push('\n'.repeat(newlinesBefore), markdown.slice(start, end));
  buffer.trailingNewlines = markdown.length - end;
}

function isBlankElement(element: HTMLElement): boolean {
  return !['A', 'TH', 'TD'].includes(element.nodeName)
    && /^\s*$/.test(element.textContent ?? '')
    && !TURNDOWN_VOID_TAGS.includes(element.nodeName.toUpperCase())
    && !element.querySelector(TURNDOWN_VOID_SELECTOR);
}

function inlineSiblingText(sibling: Node | null): string {
  if (!sibling) return '';
  if (isText(sibling)) return sibling.data;
  return isElement(sibling) && !isTurndownBlock(sibling) ? (sibling.textContent ?? '') : '';
}

function getFlankingWhitespace(element: HTMLElement, isBlock: boolean) {
  if (isBlock) return { leading: '', trailing: '' };
  const text = element.textContent ?? '';
  const needsLeading = /^[ \r\n\t]/.test(text) && !inlineSiblingText(element.previousSibling).endsWith(' ');
  const needsTrailing = /[ \r\n\t]/.test(text.slice(-1)) && !inlineSiblingText(element.nextSibling).startsWith(' ');
  return { leading: needsLeading ? ' ' : '', trailing: needsTrailing ? ' ' : '' };
}

function elementToMarkdown(service: TurndownService, element: HTMLElement, insideCode: boolean): string {
  const isBlock = isTurndownBlock(element);
  // Turndown's rules read these properties from the node.
  const annotated = Object.assign(element, { isBlock, isBlank: isBlankElement(element) });
  const rule = service.rules.forNode(annotated);
  if (!rule.replacement) throw new Error(`Turndown rule for ${element.nodeName} has no replacement`);

  const content = childrenToMarkdown(service, element, insideCode || element.nodeName === 'CODE');
  const { leading, trailing } = getFlankingWhitespace(element, isBlock);
  const trimmedContent = (leading || trailing) ? content.trim() : content;
  return leading + rule.replacement(trimmedContent, annotated, service.options) + trailing;
}

function nodeToMarkdown(service: TurndownService, node: Node, insideCode: boolean): string {
  if (isText(node)) return insideCode ? node.data : service.escape(node.data);
  return isElement(node) ? elementToMarkdown(service, node, insideCode) : '';
}

function childrenToMarkdown(service: TurndownService, parent: Node, insideCode: boolean): string {
  const buffer: MarkdownBuffer = { parts: [], trailingNewlines: 0 };
  for (let child = parent.firstChild; child; child = child.nextSibling) {
    appendMarkdown(buffer, nodeToMarkdown(service, child, insideCode));
  }
  return buffer.parts.join('') + '\n'.repeat(buffer.trailingNewlines);
}

/**
 * Make a Turndown 4 service convert HTML strings in linear time.
 *
 * Turndown rescans and copies all of the preceding output each time it
 * appends a node, which takes over 30 seconds on very long documents. That code is
 * private to Turndown, so the HTML is wrapped in a `ROOT_TAG` element, and
 * when Turndown (having parsed it and collapsed its whitespace) looks up the
 * rule for that element, its children are converted here and removed, leaving
 * Turndown nothing to traverse. The output is the same as Turndown's.
 */
export function makeTurndownLinear(service: TurndownService) {
  const originalTurndown = service.turndown.bind(service);
  const originalForNode = service.rules.forNode.bind(service.rules);

  service.rules.forNode = (node) => {
    if (node.nodeName.toLowerCase() !== ROOT_TAG) return originalForNode(node);
    const markdown = childrenToMarkdown(service, node, false);
    Object.assign(node, { flankingWhitespace: { leading: '', trailing: '' } });
    node.replaceChildren();
    return { filter: () => true, replacement: () => markdown };
  };
  service.turndown = (input) => originalTurndown(
    typeof input === 'string' && input ? `<${ROOT_TAG}>${input}</${ROOT_TAG}>` : input
  );
}

function getItemIndex(itemIndexes: WeakMap<Node, Map<Node, number>>, list: HTMLElement, item: Node): number {
  const indexes = itemIndexes.get(list)
    ?? new Map(Array.from(list.children, (child, index) => [child, index]));
  itemIndexes.set(list, indexes);
  return indexes.get(item) ?? -1;
}

/**
 * Turndown's default rule for list items, except that it doesn't search the
 * whole list for each item's number.
 */
export function makeListItemRule(): TurndownService.Rule {
  const itemIndexes = new WeakMap<Node, Map<Node, number>>();

  return {
    filter: 'li',
    replacement: (content, node, options) => {
      const indentedContent = content
        .replace(/^\n+/, '')
        .replace(/\n+$/, '\n')
        .replace(/\n/g, '\n    ');
      const list = node.parentElement;
      const start = Number(list?.getAttribute('start') || 1);
      const prefix = list?.nodeName === 'OL'
        ? `${start + getItemIndex(itemIndexes, list, node)}.  `
        : `${options.bulletListMarker}   `;
      const separator = node.nextSibling && !indentedContent.endsWith('\n') ? '\n' : '';
      return prefix + indentedContent + separator;
    },
  };
}
