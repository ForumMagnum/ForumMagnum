import { randomId } from '../../lib/random';
import { convertFromRaw } from 'draft-js';
import { draftToHTML } from '../draftConvert';
import { captureException } from '@/lib/sentryWrapper';
import type TurndownService from 'turndown';
import { isAnyTest } from '../../lib/executionEnvironment';
import { cheerioParse, cheerioParseDocument } from '../utils/htmlUtil';
import { sanitize } from "@/lib/utils/sanitize";
import { filterWhereFieldsNotNull } from '../../lib/utils/typeGuardUtils';
import { getMarkdownIt, getMarkdownItNoMathjax } from '@/lib/utils/markdownItPlugins';
import { formatMathToken } from '@/lib/utils/mathTokens';
import type { Cheerio, CheerioAPI, Element as CheerioElement } from 'cheerio';
import type { DataNode } from 'domhandler';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { CHTML } from 'mathjax-full/js/output/chtml.js';
import { type LiteAdaptor, liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { type LiteElement } from 'mathjax-full/js/adaptors/lite/Element';
// Preload all HTML entity tables. Without this, parsing content that contains
// a less-common entity makes MathJax try to lazy-load the entity table via
// mathjax.asyncLoad, which isn't configured here; the parse fails ("Can't find
// handler for document", leaving math unrendered) and the load rejection is
// unhandled.
import 'mathjax-full/js/util/entities/all.js';
import IframeWidgetSrcdocs from '@/server/collections/iframeWidgetSrcdocs/collection';
import { ServerSafeNode } from '@/lib/domParser';
import {
  formatMentionToken,
  isMentionKind,
  MENTION_DOM_CLASS,
} from '@/components/research/lexical/mentionFormat';
import {
  QUERY_INPUT_DOM_CLASS,
  QUERY_INPUT_BASE_ENVIRONMENT_ATTR,
  QUERY_INPUT_RUNTIME_ATTR,
} from '@/components/research/lexical/QueryInputNode';

function escapeMarkerAttr(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

const blockTags = new Set([
  'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DIV', 'DL', 'DT', 'DD', 'FIELDSET',
  'FIGCAPTION', 'FIGURE', 'FOOTER', 'FORM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'HEADER', 'HR', 'LI', 'MAIN', 'NAV', 'NOSCRIPT', 'OL', 'P', 'PRE', 'SECTION',
  'TABLE', 'TFOOT', 'UL',
]);

const isBlockTag = (nodeName: string): boolean => blockTags.has(nodeName);

/**
 * Suggestion `<ins>`/`<del>` elements are written to markdown as raw HTML
 * tags (see the suggestion-insertion/deletion rules), so the markdown
 * character at either edge of one is the tag's `<` or `>`, not its text.
 */
const isRawTagElement = (node: Node): boolean =>
  node.nodeType === ServerSafeNode.ELEMENT_NODE && (node.nodeName === 'INS' || node.nodeName === 'DEL');

function firstOutputCharOfNode(node: Node): string | undefined {
  const text = node.textContent;
  if (!text) return undefined;
  if (isRawTagElement(node)) return '<';
  if (node.nodeType !== ServerSafeNode.ELEMENT_NODE) return text[0];
  for (let child = node.firstChild; child; child = child.nextSibling) {
    const ch = firstOutputCharOfNode(child);
    if (ch !== undefined) return ch;
  }
  return undefined;
}

function lastOutputCharOfNode(node: Node): string | undefined {
  const text = node.textContent;
  if (!text) return undefined;
  if (isRawTagElement(node)) return '>';
  if (node.nodeType !== ServerSafeNode.ELEMENT_NODE) return text[text.length - 1];
  for (let child = node.lastChild; child; child = child.previousSibling) {
    const ch = lastOutputCharOfNode(child);
    if (ch !== undefined) return ch;
  }
  return undefined;
}

/**
 * The character that immediately follows `node` in the markdown output,
 * ascending out of inline wrappers. `node.nextSibling` alone is null when a
 * math-tex span is the last child of an inline element (a styled `<span>`, an
 * `<a>`, …), which would miss a following digit. Ascent stops at the enclosing
 * block: a digit that starts the next block cannot fuse with this equation's
 * closing `$`, so the bare `$…$` form stays safe across a block boundary.
 */
function firstCharFollowingNode(node: Node): string | undefined {
  let current: Node | null = node;
  while (current) {
    for (let sibling = current.nextSibling; sibling; sibling = sibling.nextSibling) {
      const ch = firstOutputCharOfNode(sibling);
      if (ch !== undefined) {
        return ch;
      }
    }
    const parent: Node | null = current.parentNode;
    if (!parent || (parent.nodeType === ServerSafeNode.ELEMENT_NODE && isBlockTag(parent.nodeName))) {
      return undefined;
    }
    if (isRawTagElement(parent)) {
      return '<';
    }
    current = parent;
  }
  return undefined;
}

/** Mirror of `firstCharFollowingNode`: the character immediately preceding `node`. */
function lastCharPrecedingNode(node: Node): string | undefined {
  let current: Node | null = node;
  while (current) {
    for (let sibling = current.previousSibling; sibling; sibling = sibling.previousSibling) {
      const ch = lastOutputCharOfNode(sibling);
      if (ch !== undefined) {
        return ch;
      }
    }
    const parent: Node | null = current.parentNode;
    if (!parent || (parent.nodeType === ServerSafeNode.ELEMENT_NODE && isBlockTag(parent.nodeName))) {
      return undefined;
    }
    if (isRawTagElement(parent)) {
      return '>';
    }
    current = parent;
  }
  return undefined;
}

// CommonMark's punctuation set, used by its emphasis flanking rules: the
// Unicode P and S general categories (the spec's "Unicode punctuation
// character"). ASCII-only matching here would emit unparseable emphasis next
// to curly quotes and other typographic punctuation.
const COMMONMARK_PUNCTUATION = /[\p{P}\p{S}]/u;

const isFlankingWhitespaceOrBoundary = (ch: string | undefined): boolean =>
  ch === undefined || /\s/.test(ch);

/**
 * Emphasis replacement that only emits delimiters CommonMark can parse back.
 *
 * A delimiter run can open emphasis only if it is left-flanking: not followed
 * by whitespace, and not followed by punctuation unless preceded by
 * whitespace/punctuation (mirrored for closing). Emitting markers that
 * violate this — e.g. `boundaries**.**` for `boundaries<b>.</b>` — produces
 * literal asterisks in the rendered output, corrupting the text. In that
 * case the content is emitted unwrapped: dropping the formatting is the
 * faithful-text choice, and there is no valid markdown spelling anyway.
 */
function flankingAwareEmphasis(marker: string): (content: string, node: Node) => string {
  return (content, node) => {
    const match = content.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const leading = match?.[1] ?? '';
    const core = match?.[2] ?? content;
    const trailing = match?.[3] ?? '';
    if (!core) return content;

    // Turndown relocates the element's edge whitespace outside the
    // replacement, so when the node's own text had it, the effective
    // neighbor character is a space.
    const nodeText = node.textContent ?? '';
    const charBefore = /^\s/.test(nodeText) ? ' ' : lastCharPrecedingNode(node);
    const charAfter = /\s$/.test(nodeText) ? ' ' : firstCharFollowingNode(node);

    const canOpen = !COMMONMARK_PUNCTUATION.test(core[0])
      || isFlankingWhitespaceOrBoundary(charBefore)
      || COMMONMARK_PUNCTUATION.test(charBefore ?? '');
    const canClose = !COMMONMARK_PUNCTUATION.test(core[core.length - 1])
      || isFlankingWhitespaceOrBoundary(charAfter)
      || COMMONMARK_PUNCTUATION.test(charAfter ?? '');
    if (!canOpen || !canClose) {
      return leading + core + trailing;
    }
    return `${leading}${marker}${core}${marker}${trailing}`;
  };
}

function isLexicalIframeWidgetElement(node: Node): node is Element {
  if (node?.nodeType !== ServerSafeNode.ELEMENT_NODE) {
    return false;
  }
  const element = node as Element;
  return element.nodeName.toUpperCase() === 'IFRAME'
    && element.getAttribute('data-lexical-iframe-widget') !== null;
}

function iframeWidgetElementToMarkdown(element: Element): string {
  const widgetId = element.getAttribute('data-widget-id') ?? '';
  const widgetMarkup = element.getAttribute('srcdoc') ?? '';
  return `\n\n\`\`\`widget[${widgetId}]\n${widgetMarkup}\n\`\`\`\n\n`;
}

// Strip the srcdoc attribute from iframe widgets. Iframe-widget srcdocs contain HTML
// markup and an injected resize script, none of which is user-authored prose; leaving
// them in inflates word-count estimates (and similar markdown-derived analyses) by
// hundreds or thousands of tokens per widget.
function stripIframeWidgetSrcdocs(html: string): string {
  if (!html.includes('data-lexical-iframe-widget')) {
    return html;
  }
  const $ = cheerioParse(html);
  $('iframe[data-lexical-iframe-widget]').removeAttr('srcdoc');
  return $.html();
}

// Turndown escapes every `[` and `]` in text as `\[` / `\]`. That's valid
// CommonMark, but the agent markdown dialect also reads `\[…\]` as display
// math, so prose like "He said [...] and" came back as an equation when an
// agent re-inserted it. How a bracket can be written instead depends on its
// surroundings, which can come from other nodes (a `(` in the next text node,
// an enclosing link), so text brackets, and the brackets of link labels
// (which constrain the text brackets inside them), go into Turndown's output
// as placeholders, and `resolveBracketPlaceholders` writes each one with the
// whole document's markdown in view. The placeholders are Unicode
// noncharacters, which are reserved for internal use like this;
// `markTextBrackets` replaces any that occur in the text itself.
const TEXT_BRACKET_OPEN = '\uFDD0';
const TEXT_BRACKET_CLOSE = '\uFDD1';
const LABEL_BRACKET_OPEN = '\uFDD2';
const LABEL_BRACKET_CLOSE = '\uFDD3';
const BRACKET_PLACEHOLDERS = /[\uFDD0-\uFDD3]/g;
// Stands in for a text `[` that must be escaped, until `writeEscapedOpeners`
// picks how.
const ESCAPED_TEXT_BRACKET_OPEN = '\uFDD4';
const INTERNAL_CHARACTERS = /[\uFDD0-\uFDD4]/g;

function markTextBrackets(text: string): string {
  return text
    .replace(INTERNAL_CHARACTERS, '\uFFFD')
    .replace(/\[/g, TEXT_BRACKET_OPEN)
    .replace(/\]/g, TEXT_BRACKET_CLOSE);
}

function escapeMarkingTextBrackets(defaultEscape: (text: string) => string, text: string): string {
  return defaultEscape(markTextBrackets(text));
}

interface TextBracketMatches {
  /** The index of every bracket placeholder, in order. */
  placeholders: number[]
  /** Each paired text bracket's index, mapped to its partner's. */
  partners: Map<number, number>
  /** The indices of text brackets inside a link label. */
  insideLabel: Set<number>
}

/**
 * Pair up the text brackets in Turndown output. Each `]` pairs with the
 * nearest unpaired `[` in the same paragraph and the same link label; a pair
 * straddling a label bracket couldn't be written bare without moving where
 * the label ends.
 */
function matchTextBrackets(markdown: string): TextBracketMatches {
  const placeholders: number[] = [];
  const partners = new Map<number, number>();
  const insideLabel = new Set<number>();
  // A stack of unpaired openers per enclosing label, outermost first.
  let openers: number[][] = [[]];
  for (let i = 0; i < markdown.length; i++) {
    const ch = markdown[i];
    if (ch === '\n' && markdown[i + 1] === '\n') {
      openers = [[]];
    } else if (ch === LABEL_BRACKET_OPEN) {
      placeholders.push(i);
      openers.push([]);
    } else if (ch === LABEL_BRACKET_CLOSE) {
      placeholders.push(i);
      if (openers.length > 1) openers.pop();
    } else if (ch === TEXT_BRACKET_OPEN || ch === TEXT_BRACKET_CLOSE) {
      placeholders.push(i);
      if (openers.length > 1) insideLabel.add(i);
      const labelOpeners = openers[openers.length - 1];
      if (ch === TEXT_BRACKET_OPEN) {
        labelOpeners.push(i);
      } else {
        const opener = labelOpeners.pop();
        if (opener !== undefined) {
          partners.set(opener, i);
          partners.set(i, opener);
        }
      }
    }
  }
  return { placeholders, partners, insideLabel };
}

/** The character at `index` of Turndown output, reading placeholders as brackets. */
function outputCharAt(markdown: string, index: number): string | undefined {
  const ch = markdown[index];
  if (ch === TEXT_BRACKET_OPEN || ch === LABEL_BRACKET_OPEN) return '[';
  if (ch === TEXT_BRACKET_CLOSE || ch === LABEL_BRACKET_CLOSE) return ']';
  return ch;
}

/**
 * Whether a pair of text brackets can be written bare. Not when its
 * surroundings would make it markdown syntax: an inline link, reference link
 * or link definition (`](`, `][`, `]:`), a footnote reference (`[^`), an
 * inline footnote (`^[`) or a research mention (`@[`). Nor after a
 * backslash, which would make `\\[`, the reader dialect's display-math
 * opener.
 */
function canWritePairBare(markdown: string, open: number, close: number): boolean {
  const following = outputCharAt(markdown, close + 1);
  const preceding = outputCharAt(markdown, open - 1);
  return !(following && '([:'.includes(following))
    && outputCharAt(markdown, open + 1) !== '^'
    && !(preceding && '^@\\'.includes(preceding));
}

/**
 * Whether a text `[` that isn't in a bare pair can still be written bare.
 * Outside link labels it can't start a link: the text `]`s that aren't bare
 * are escaped, so every bare `]` after it in its paragraph closes a `[` that
 * comes after it. Inside a label it would leave the label's brackets
 * unbalanced, so the label wouldn't close. Before `^` it could start a
 * footnote definition, whose parser ignores the `]`'s escape; after a
 * backslash it would make `\\[`.
 */
function canWriteOpenerBare(markdown: string, index: number, matches: TextBracketMatches): boolean {
  return !matches.insideLabel.has(index)
    && outputCharAt(markdown, index + 1) !== '^'
    && outputCharAt(markdown, index - 1) !== '\\';
}

function writeBracketPlaceholder(markdown: string, index: number, matches: TextBracketMatches): string {
  switch (markdown[index]) {
    case LABEL_BRACKET_OPEN:
      return '[';
    case LABEL_BRACKET_CLOSE:
      return ']';
    case TEXT_BRACKET_OPEN: {
      const close = matches.partners.get(index);
      const bare = (close !== undefined && canWritePairBare(markdown, index, close))
        || canWriteOpenerBare(markdown, index, matches);
      return bare ? '[' : ESCAPED_TEXT_BRACKET_OPEN;
    }
    default: {
      const open = matches.partners.get(index);
      return open !== undefined && canWritePairBare(markdown, open, index) ? ']' : '\\]';
    }
  }
}

function writeEscapedOpenersInParagraph(paragraph: string): string {
  const lastEscapedCloser = paragraph.lastIndexOf('\\]');
  let result = '';
  let start = 0;
  for (
    let marker = paragraph.indexOf(ESCAPED_TEXT_BRACKET_OPEN);
    marker >= 0;
    marker = paragraph.indexOf(ESCAPED_TEXT_BRACKET_OPEN, start)
  ) {
    result += paragraph.slice(start, marker) + (marker < lastEscapedCloser ? '&#91;' : '\\[');
    start = marker + 1;
  }
  return result + paragraph.slice(start);
}

/**
 * Write each text `[` marked for escaping as `\[`, or, where a `\]` follows
 * it in its paragraph, as `&#91;`: the agent dialect reads `\[…\]` as display
 * math however much other syntax lies between them.
 */
function writeEscapedOpeners(markdown: string): string {
  if (!markdown.includes(ESCAPED_TEXT_BRACKET_OPEN)) return markdown;
  return markdown.split('\n\n').map(writeEscapedOpenersInParagraph).join('\n\n');
}

/**
 * Write the bracket placeholders in Turndown output (see `TEXT_BRACKET_OPEN`).
 * Label brackets are written bare, and so are text brackets wherever that
 * can't be read as markdown syntax. Other text `]`s are escaped as `\]`, and
 * other text `[`s as `\[` or `&#91;` (see `canWriteOpenerBare` and
 * `writeEscapedOpeners`).
 */
function resolveBracketPlaceholders(markdown: string): string {
  if (markdown.search(BRACKET_PLACEHOLDERS) < 0) return markdown;
  const matches = matchTextBrackets(markdown);
  let result = '';
  let start = 0;
  for (const index of matches.placeholders) {
    result += markdown.slice(start, index) + writeBracketPlaceholder(markdown, index, matches);
    start = index + 1;
  }
  return writeEscapedOpeners(result + markdown.slice(start));
}

function hasBalancedParentheses(text: string): boolean {
  let depth = 0;
  for (const ch of text) {
    if (ch === '(') {
      depth++;
    } else if (ch === ')') {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

/**
 * Write a URL as a markdown link destination. CommonMark accepts a bare
 * destination only without whitespace and with balanced parentheses, and
 * reads a backslash in it as an escape; any other URL is written in the
 * `<…>` form, which parses back to the same URL.
 */
function markdownLinkDestination(url: string): string {
  if (/^[^\s<>\\]*$/.test(url) && hasBalancedParentheses(url)) {
    return url;
  }
  return `<${url.replace(/[\r\n]/g, '').replace(/([<>\\])/g, '\\$1')}>`;
}

let _turndownService: TurndownService|null = null;
const TURNDOWN_BUILD_MARKER = 'widget-markdown-v12-suggestion-whitespace';
function getTurndown(): TurndownService {
  const cachedMarker = (_turndownService as AnyBecauseHard | null)?.__buildMarker;
  if (!_turndownService || cachedMarker !== TURNDOWN_BUILD_MARKER) {
    const TurndownService: typeof import('turndown') = require('turndown');
    const {gfm} = require('@truto/turndown-plugin-gfm');

    const indentMarkdown = (markdown: string, indentLevel: number): string => {
      if (indentLevel <= 0) return markdown;
      const prefix = "\t".repeat(indentLevel);
      return markdown
        .split("\n")
        .map((line) => (line.length ? `${prefix}${line}` : line))
        .join("\n");
    };

    const turndownService = new TurndownService({
      blankReplacement: (content: string, node: Node) => {
        if (isLexicalIframeWidgetElement(node)) {
          return iframeWidgetElementToMarkdown(node);
        }
        if (hasDataMarkdownAttribute(node)) {
          const element = node as Element;
          const markdown = element.getAttribute('data-markdown') ?? '';
          const indentLevel = Number.parseInt(element.getAttribute('data-indent-level') ?? "0", 10) || 0;
          const indentedMarkdown = indentMarkdown(unescape(markdown), indentLevel);
          return `\n\n${indentedMarkdown}\n\n`
        }
        if (node?.nodeType === ServerSafeNode.ELEMENT_NODE && isBlockTag(node.nodeName)) {
          return '\n\n'
        }
        // For an inline element whose only content is non-ASCII whitespace
        // (e.g. <i><span>&nbsp;</span></i> produced by Lexical when a user
        // italicizes a single space), Turndown's flankingWhitespace pass
        // doesn't see the whitespace (it only matches [ \r\n\t]), so the
        // entire element collapses to "" — joining the surrounding words
        // together. Return the textContent so the whitespace survives.
        if (node?.nodeType === ServerSafeNode.ELEMENT_NODE) {
          const text = (node as Element).textContent ?? '';
          if (text && /^\s+$/.test(text) && !/^[ \r\n\t\f\v]+$/.test(text)) {
            return text;
          }
        }
        return ''
      },
    })
    turndownService.addRule('iframe-widget-markdown', {
      filter: ['iframe'],
      replacement: (_content, node) => {
        const element = node as Element;
        if (element.getAttribute('data-lexical-iframe-widget') === null) {
          return element.outerHTML;
        }
        return iframeWidgetElementToMarkdown(element);
      }
    })
    turndownService.addRule('llm-content-block', {
      filter: (node) =>
        node.nodeName === 'DIV' && !!node.classList?.contains('llm-content-block'),
      replacement: (content, node) => {
        const element = node as Element;
        const modelName = element.getAttribute('data-model-name') || 'unknown model';
        const trimmed = content.trim();
        return `\n\n%%% llm-output model="${modelName}"\n\n${trimmed}\n\n%%% /llm-output\n\n`;
      },
    })
    turndownService.addRule('research-query-input', {
      filter: (node) =>
        node.nodeName === 'DIV' && !!node.classList?.contains(QUERY_INPUT_DOM_CLASS),
      replacement: (content, node) => {
        const element = node as Element;
        const baseEnvironmentId = element.getAttribute(QUERY_INPUT_BASE_ENVIRONMENT_ATTR);
        const runtime = element.getAttribute(QUERY_INPUT_RUNTIME_ATTR);
        const attrSuffix =
          (baseEnvironmentId ? ` baseEnvironmentId="${escapeMarkerAttr(baseEnvironmentId)}"` : '') +
          (runtime ? ` runtime="${escapeMarkerAttr(runtime)}"` : '');
        const trimmed = content.trim();
        return `\n\n%%% query-input${attrSuffix}\n\n${trimmed}\n\n%%% /query-input\n\n`;
      },
    })
    turndownService.addRule('research-agent-block', {
      filter: (node) =>
        node.nodeName === 'DIV' && !!node.classList?.contains('research-agent-block'),
      replacement: (_content, node) => {
        const element = node as Element;
        const conversationId = element.getAttribute('data-conversation-id') ?? '';
        const producedBy = element.getAttribute('data-produced-by-conversation-id');
        const title = element.getAttribute('data-conversation-title');
        const lastActivityAt = element.getAttribute('data-conversation-last-activity-at');
        const attrs: string[] = [`conversationId="${escapeMarkerAttr(conversationId)}"`];
        if (title !== null) attrs.push(`title="${escapeMarkerAttr(title)}"`);
        if (lastActivityAt !== null) attrs.push(`lastActivityAt="${escapeMarkerAttr(lastActivityAt)}"`);
        if (producedBy) attrs.push(`producedByConversationId="${escapeMarkerAttr(producedBy)}"`);
        return `\n\n%%% agent-block ${attrs.join(' ')} %%%\n\n`;
      },
    })
    turndownService.addRule('research-mention', {
      filter: (node) =>
        node.nodeName === 'SPAN' && !!node.classList?.contains(MENTION_DOM_CLASS),
      replacement: (_content, node) => {
        const element = node as Element;
        const kind = element.getAttribute('data-mention-kind');
        const id = element.getAttribute('data-mention-id');
        const title = element.getAttribute('data-mention-title') ?? '';
        if (!isMentionKind(kind) || !id) return '';
        return formatMentionToken({ kind, id, title });
      },
    })
    turndownService.use(gfm); // Add support for strikethrough and tables
    turndownService.addRule('suggestion-deletion', {
      filter: ['del'],
      replacement: (content) => `<del>${unguardSuggestionWhitespace(content)}</del>`
    })
    turndownService.addRule('suggestion-insertion', {
      filter: ['ins'],
      replacement: (content) => `<ins>${unguardSuggestionWhitespace(content)}</ins>`
    })
    turndownService.remove('style') // Make sure we don't add the content of style tags to the markdown
    turndownService.addRule('raw-markdown', {
      filter: (node, options) => hasDataMarkdownAttribute(node),
      replacement: (content, node) => {
        const element = node as Element;
        const markdown = element.getAttribute('data-markdown') ?? '';
        const indentLevel = Number.parseInt(element.getAttribute('data-indent-level') ?? "0", 10) || 0;
        const indentedMarkdown = indentMarkdown(unescape(markdown), indentLevel);
        return `\n\n${indentedMarkdown}\n\n`
      }
    })
    turndownService.addRule('markdown-title', {
      filter: (node, options) => node.classList?.contains('markdown-title'),
      replacement: (content) => `# ${content.trim()}\n\n`,
    })
    turndownService.addRule('footnote-ref', {
      filter: (node, options) => node.classList?.contains('footnote-reference'),
      replacement: (content, node) => {
        // Use the data-footnote-id attribute to get the footnote id
        const id = (node as unknown as Element).getAttribute('data-footnote-id') || 'MISSING-ID'
        return `[^${id}]`
      }
    })
    
    turndownService.addRule('footnote', {
      filter: (node, options) => node.classList?.contains('footnote-item'),
      replacement: (content, node) => {
        // Use the data-footnote-id attribute to get the footnote id
        const id = (node as unknown as Element).getAttribute('data-footnote-id') || 'MISSING-ID'

        // Convert the footnote-content div with the same rules as the body,
        // so links and emphasis inside footnotes survive (`textContent` drops
        // them). A footnote definition is a single line, so block breaks
        // between its paragraphs collapse to spaces.
        const contentElement = (node as unknown as Element).querySelector<HTMLElement>('.footnote-content')
        const text = contentElement
          ? turndownService.turndown(contentElement).replace(/\s*\n\s*/g, ' ').trim()
          : ''
        return `[^${id}]: ${text} \n\n`
      }
    })
    // CommonMark link text cannot contain blank lines, but an anchor wrapping
    // block content (a clickable figure/image) otherwise emits
    // `[\n\n![alt](img)\n\n](target)`, which renders as literal brackets.
    // Collapse the link text onto one line; mirrors Turndown's default
    // inlineLink rule otherwise.
    turndownService.addRule('inline-link-single-line', {
      filter: (node, options) =>
        options.linkStyle === 'inlined'
        && node.nodeName === 'A'
        && !!(node as Element).getAttribute('href'),
      replacement: (content, node) => {
        const element = node as Element;
        const href = (element.getAttribute('href') ?? '').replace(/([()])/g, '\\$1');
        const rawTitle = element.getAttribute('title');
        const title = rawTitle ? ` "${rawTitle.replace(/(\n+\s*)+/g, ' ').replace(/"/g, '\\"')}"` : '';
        const singleLineContent = content.replace(/\s*\n\s*/g, ' ').trim();
        if (!singleLineContent) return '';
        return `${LABEL_BRACKET_OPEN}${singleLineContent}${LABEL_BRACKET_CLOSE}(${href}${title})`;
      }
    })
    // Turndown's default image rule writes the URL and alt text raw, which
    // doesn't parse back as an image when the URL contains spaces or
    // unbalanced parentheses, or the alt text has unbalanced brackets or
    // line breaks.
    turndownService.addRule('image', {
      filter: 'img',
      replacement: (_content, node) => {
        const element = node as Element;
        const src = element.getAttribute('src') ?? '';
        if (!src) return '';
        const alt = markTextBrackets((element.getAttribute('alt') ?? '')
          .replace(/\s*\n\s*/g, ' ')
          .replace(/\\/g, '\\\\'));
        const rawTitle = element.getAttribute('title');
        const title = rawTitle ? ` "${rawTitle.replace(/(\n+\s*)+/g, ' ').replace(/"/g, '\\"')}"` : '';
        return `!${LABEL_BRACKET_OPEN}${alt}${LABEL_BRACKET_CLOSE}(${markdownLinkDestination(src)}${title})`;
      }
    })
    turndownService.addRule('subscript', {
      filter: ['sub'],
      replacement: (content) => `~${content}~`
    })
    turndownService.addRule('supscript', {
      filter: ['sup'],
      replacement: (content) => `^${content}^`
    })
    turndownService.addRule('italic', {
      filter: ['i', 'em'],
      replacement: flankingAwareEmphasis('*'),
    })
    turndownService.addRule('bold', {
      filter: ['b', 'strong'],
      replacement: flankingAwareEmphasis('**'),
    })
    // The `\(…\)` / `\[…\]` annotation delimiters, with one backslash in the
    // raw DOM text; a second is tolerated for content that carries an extra
    // level of escaping.
    const convertMathDelimiters = (text: string, followingChar?: string): string | null => {
      const trimmed = text.trim();
      const inlineMatch = trimmed.match(/^\\{1,2}\(([\s\S]*?)\\{1,2}\)$/);
      if (inlineMatch) {
        // `followingChar` lets `formatMathToken` fall back to the `\(…\)` form
        // when the bare `$…$` form would not round-trip (e.g. before a digit).
        return formatMathToken({ equation: inlineMatch[1], inline: true }, followingChar);
      }
      const blockMatch = trimmed.match(/^\\{1,2}\[([\s\S]*?)\\{1,2}\]$/);
      if (blockMatch) {
        // Display equations are block-level here: pad with blank lines so the
        // `$$…$$` sits on its own lines in the surrounding markdown.
        return `\n\n${formatMathToken({ equation: blockMatch[1], inline: false })}\n\n`;
      }
      return null;
    };

    //If we have a math-tex block, we want to convert it to markdown math delimiters
    turndownService.addRule('latex-spans', {
      filter: (node, options) => node.classList?.contains('math-tex'),
      replacement: (_content, node) => {
        const followingChar = firstCharFollowingNode(node);
        // Take the equation from the DOM text directly rather than from
        // `content`: content has been through Turndown's markdown escaping,
        // and un-escaping it cannot distinguish an escaped `\` from a
        // genuine LaTeX `\\` row separator (which it halved, corrupting
        // array/matrix equations).
        const rawText = node.textContent ?? '';
        const converted = convertMathDelimiters(rawText, followingChar);
        return converted ?? rawText;
      }
    })
    
    // Collapsible-section markers are line-anchored syntax: without the
    // blank-line padding they can fuse onto the preceding block's text
    // ("…it). +++ Can I…"), where consumers' line-start parsing misses them.
    turndownService.addRule('collapsible-section-start', {
      filter: (node, options) => node.classList?.contains('detailsBlockTitle'),
      replacement: (content) => `\n\n+++ ${content.trim()}\n\n`
    });
    turndownService.addRule('collapsible-section-end', {
      filter: (node, options) => node.classList?.contains('detailsBlock'),
      replacement: (content) => `\n\n${content.trim()}\n\n+++\n\n`
    });

    // Spoiler blocks: `<div class="spoilers">…</div>` → `>!`-prefixed lines.
    // Lexical's SpoilerNode and the legacy DraftJS pipeline both produce this
    // canonical wrapper. Each line of the inner markdown gets `>! ` prefixed
    // (or just `>!` for paragraph-separator blank lines).
    const prefixSpoilerLines = (content: string): string => {
      const trimmed = content.replace(/^\n+|\n+$/g, '');
      if (!trimmed) return '';
      return trimmed.split('\n').map((line) => line ? `>! ${line}` : '>!').join('\n');
    };
    turndownService.addRule('spoiler-block', {
      filter: (node) =>
        node.nodeName === 'DIV' && !!node.classList?.contains('spoilers'),
      replacement: (content) => {
        const prefixed = prefixSpoilerLines(content);
        return prefixed ? `\n\n${prefixed}\n\n` : '';
      },
    });
    // Backwards-compat: a bare `<p class="spoiler-v2">` (legacy DraftJS form
    // before `wrapSpoilerTags` runs) should still serialize as a spoiler
    // line, so it round-trips through the agent API.
    turndownService.addRule('spoiler-paragraph-v2', {
      filter: (node) =>
        node.nodeName === 'P' && !!node.classList?.contains('spoiler-v2'),
      replacement: (content) => {
        const prefixed = prefixSpoilerLines(content);
        return prefixed ? `\n\n${prefixed}\n\n` : '';
      },
    });
    turndownService.escape = escapeMarkingTextBrackets.bind(null, turndownService.escape.bind(turndownService));
    (turndownService as AnyBecauseHard).__buildMarker = TURNDOWN_BUILD_MARKER;
    _turndownService = turndownService;
  }
  return _turndownService;
}

function hasDataMarkdownAttribute(node: Node): boolean {
  return node?.nodeType === ServerSafeNode.ELEMENT_NODE
    && typeof (node as Element).getAttribute === 'function'
    && (node as Element).getAttribute('data-markdown') !== null
}

let _mathjax3: {
  adaptor: LiteAdaptor;
  tex: TeX<unknown, unknown, unknown>;
  chtml: CHTML<LiteElement, unknown, unknown>;
} | null = null;

function getMathjax3() {
  if (_mathjax3) return _mathjax3;

  const adaptor = liteAdaptor();
  // eslint-disable-next-line babel/new-cap
  RegisterHTMLHandler(adaptor);

  const tex = new TeX({
    packages: AllPackages,
  });

  const chtml = new CHTML<LiteElement, unknown, unknown>({
    fontURL: 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/output/chtml/fonts/woff-v2',
    scale: 0.92
  });

  _mathjax3 = { adaptor, tex, chtml };
  return _mathjax3;
}

/**
 * Render LaTeX math expressions in an HTML fragment using MathJax 3, and
 * sanitize the result.
 *
 * Replaces inline (\(...\)) and display ($$...$$ / \[...\]) TeX delimiters
 * with pre-rendered CHTML elements. The required MathJax CSS is inlined
 * before the first rendered element so that it travels with the content
 * into RSS feeds, scrapers, etc.
 */
export function renderMathInHtml(html: string): string {
  return renderMath(html, true);
}

/**
 * Like `renderMathInHtml`, but for HTML that is deliberately left unsanitized
 * (admin-authored contents of type "html").
 */
export function renderMathInUnsanitizedHtml(html: string): string {
  return renderMath(html, false);
}

function renderMath(html: string, sanitizeOutput: boolean): string {
  if (isAnyTest) return html;

  try {
    const { adaptor, tex, chtml } = getMathjax3();

    const doc = mathjax.document(html, {
      InputJax: tex,
      OutputJax: chtml,
    });

    doc.render();

    for (const item of doc.math) {
      const container = item.typesetRoot;
      if (!container) {
        continue;
      }
      if (item.display && isEmptyMathContainer(adaptor, container)) {
        adaptor.remove(container);
        continue;
      }
      // Attach the TeX source to each rendered equation. CHTML output has no
      // text content (glyphs are drawn via CSS), so without this the equation is
      // invisible to screen readers; MathNode.importDOM also relies on
      // aria-label to recover the equation when converting rendered HTML back
      // into the editor.
      adaptor.setAttribute(container, 'aria-label', item.math);
      adaptor.setAttribute(container, 'role', 'math');
    }

    const renderedHtml: string = adaptor.innerHTML(adaptor.body(doc.document));
    // MathJax's serializer doesn't escape `<` and `>` in attribute values, or
    // anything at all in style attributes (which TeX like \color{...} controls),
    // so its output must be sanitized again.
    const outputHtml = sanitizeOutput ? sanitize(renderedHtml) : renderedHtml;
    const css: string = adaptor.textContent(chtml.styleSheet(doc));
    return insertStylesheetBeforeFirstEquation(outputHtml, css);
  } catch (err) {
    captureException(err);
    // eslint-disable-next-line no-console
    console.error('Error rendering math with MathJax:', err);
    return sanitizeOutput ? sanitize(html) : html;
  }
}

/**
 * Whether a rendered equation is empty. Valid equations can have no text
 * (glyphs are drawn with CSS) while still having rendered child elements.
 */
function isEmptyMathContainer(adaptor: LiteAdaptor, container: LiteElement): boolean {
  const hasRenderedChildren = adaptor.childNodes(container).some((child) => adaptor.kind(child) !== '#text');
  return !hasRenderedChildren && adaptor.textContent(container).trim() === '';
}

/**
 * Inline the MathJax CSS before the first equation, so that it's included in
 * RSS feeds, external scrapers, etc.
 */
function insertStylesheetBeforeFirstEquation(html: string, css: string): string {
  const firstEquationIndex = html.indexOf('<mjx-container');
  if (!css || firstEquationIndex < 0) {
    return html;
  }
  return `${html.slice(0, firstEquationIndex)}<style>${css}</style>${html.slice(firstEquationIndex)}`;
}

// Adapted from: https://github.com/cheeriojs/cheerio/issues/748
export const cheerioWrapAll = (toWrap: Cheerio<AnyBecauseHard>, wrapper: string, $: CheerioAPI) => {
  if (toWrap.length < 1) {
    return toWrap;
  }

  if (toWrap.length < 2 && ($ as any).wrap) { // wrap not defined in npm version,
    return ($ as any).wrap(wrapper);      // and git version fails testing.
  }

  const section = $(wrapper);
  let  marker = $('<div>');
  marker = marker.insertBefore(toWrap.first()); // in jQuery marker would remain current
  toWrap.each(function(k, v) {                  // in Cheerio, we update with the output.
    $(v).remove();
    section.append($(v));
  });
  section.insertBefore(marker);
  marker.remove();
  return section;                 // This is what jQuery would return, IIRC.
}

const spoilerClass = 'spoiler-v2' // this is the second iteration of a spoiler-tag that we've implemented. Changing the name for backwards-and-forwards compatibility

/// Given HTML which possibly contains elements tagged with with a spoiler class
/// (ie, hidden until mouseover), parse the HTML, and wrap consecutive elements
/// that all have a spoiler tag in a shared spoiler element (so that the
/// mouse-hover will reveal all of them together).
function wrapSpoilerTags(html: string): string {
  const $ = cheerioParse(html)

  // Iterate through spoiler elements, collecting them into groups. We do this
  // the hard way, because cheerio's sibling-selectors don't seem to work right.
  let spoilerBlockGroups: Array<CheerioElement[]> = [];
  let currentBlockGroup: CheerioElement[] = [];
  $(`.${spoilerClass}`).each(function(this: any) {
    const element = this;
    if (!(element?.previousSibling && $(element.previousSibling).hasClass(spoilerClass))) {
      if (currentBlockGroup.length > 0) {
        spoilerBlockGroups.push(currentBlockGroup);
        currentBlockGroup = [];
      }
    }
    currentBlockGroup.push(element);
  });
  if (currentBlockGroup.length > 0) {
    spoilerBlockGroups.push(currentBlockGroup);
  }

  // Having collected the elements into groups, wrap each group.
  for (let spoilerBlockGroup of spoilerBlockGroups) {
    cheerioWrapAll($(spoilerBlockGroup), '<div class="spoilers" />', $);
  }

  // Serialize back to HTML.
  return $.html()
}

export const handleDialogueHtml = async (html: string, context: ResolverContext): Promise<string> => {
  const { Users } = context;
  const $ = cheerioParse(html);

  $('.dialogue-message-input-wrapper').remove();
  $('.dialogue-message-input').remove();

  const userIds: string[] = [];
  $('.dialogue-message').each((idx, element) => {
    const userId = $(element).attr('user-id');
    if (userId) userIds.push(userId);
  });

  const rawUsers = await Users.find({ _id: { $in: userIds } }, {}, { _id: 1, displayName: 1 }).fetch();

  if (rawUsers.some((user) => !user.displayName)) throw new Error('Some users in dialogue have no display name'); //should never happen, better than filtering out users with no display name
  const users = filterWhereFieldsNotNull(rawUsers, "displayName"); //shouldn't get to this point if missing displayname, but need to make types happy

  const userDisplayNamesById = Object.fromEntries(users.map((user) => [user._id, user.displayName]));

  $('.dialogue-message').each((idx, element) => {
    const userId = $(element).attr('user-id');
    if (userId && userDisplayNamesById[userId]) {
      $(element)
        .prepend(`<section class="dialogue-message-header CommentUserName-author UsersNameDisplay-noColor"><b></b></section>`)
        .find('.dialogue-message-header b')
        .text(userDisplayNamesById[userId])
    }
  });

  return $.html();
};


const trimLeadingAndTrailingWhiteSpace = (html: string): string => {
  const $ = cheerioParse(`<div id="root">${html}</div>`)
  const topLevelElements = $('#root').children().get()
  // Iterate once forward until we find non-empty paragraph to trim leading empty paragraphs
  removeLeadingEmptyParagraphsAndBreaks(topLevelElements, $)
  // Then iterate backwards to trim trailing empty paragraphs
  removeLeadingEmptyParagraphsAndBreaks(topLevelElements.reverse(), $)
  return $("#root").html() || ""
}

const removeLeadingEmptyParagraphsAndBreaks = (elements: CheerioElement[], $: CheerioAPI) => {
   for (const elem of elements) {
    if (isEmptyParagraphOrBreak(elem)) {
      $(elem).remove()
    } else {
      break
    }
  }
}

const isEmptyParagraphOrBreak = (elem: CheerioElement) => {
  if (elem.type === 'tag' && elem.name === "p") {
    if (elem.children?.length === 0) return true
    if (elem.children?.length === 1 && elem.children[0]?.type === "text" && (elem.children[0] as DataNode)?.data?.trim() === "") return true
    return false
  }
  if (elem.type === 'tag' && elem.name === "br") return true
  return false
}

export async function draftJSToHtmlWithLatex(draftJS: AnyBecauseTodo) {
  const html = draftToHTML(convertFromRaw(draftJS))
  const trimmedHtml = trimLeadingAndTrailingWhiteSpace(html)
  return sanitize(wrapSpoilerTags(trimmedHtml))
}

// Fold non-breaking spaces in TEXT content to plain spaces. Turndown's
// whitespace machinery (collapse + flankingWhitespace) only recognizes ASCII
// whitespace; Lexical exports boundary spaces as &nbsp;, which Turndown
// mishandles — in some configurations dropping the space entirely (e.g.
// `<i>a</i><span>&nbsp;b c </span><i>d</i>` → `*a*b c *d*`). Markdown has no
// meaningful non-breaking space in prose, so fold them before conversion and
// let Turndown's native handling place them. The fold operates on parsed text
// nodes, not the raw string: attribute values (most importantly widget
// iframes' srcdoc, which round-trips verbatim through the agent read/write
// path) must keep their NBSPs.
function foldNbspInTextNodes(html: string): string {
  if (!/&nbsp;|&#0*160;|&#[xX]0*[aA]0;|\u00A0/.test(html)) {
    return html;
  }
  const $ = cheerioParse(html);
  $.root().find('*').addBack().contents().each((_index, node) => {
    // domhandler's isText guard can't be used here: cheerio bundles its own
    // domhandler copy, so the guard's Node type doesn't unify with the nodes
    // cheerio yields. The type/cast pair matches the emptyParagraph check above.
    if (node.type === 'text') {
      const dataNode = node as DataNode;
      dataNode.data = dataNode.data.replace(/\u00A0/g, ' ');
    }
  });
  return $.html();
}

/**
 * Server-rendered MathJax (see renderMathInHtml) draws equations with CSS, so
 * its elements contain no text, and Turndown would drop them (or, inside a
 * `math-tex` span, emit the inlined MathJax stylesheet instead). Replace each
 * equation with its TeX source, which MathJax keeps in the aria-label, in the
 * delimiters that the `latex-spans` rule converts. Turndown drops <style>
 * elements anyway, but they have to go first because that rule reads the
 * span's raw text.
 */
function restoreTexInRenderedMath(html: string): string {
  if (!html.includes('<mjx-container')) {
    return html;
  }
  const $ = cheerioParse(html);
  $('style').remove();
  $('mjx-container[aria-label]').each((_, element) => {
    const container = $(element);
    const tex = container.attr('aria-label') ?? '';
    const delimitedTex = container.attr('display') === 'true' ? `\\[${tex}\\]` : `\\(${tex}\\)`;
    container.replaceWith($('<span class="math-tex"></span>').text(delimitedTex));
  });
  return $.html();
}

/**
 * Turndown treats an inline element whose text is all whitespace as blank:
 * it drops the element and keeps only the whitespace, which would erase the
 * `<ins>`/`<del>` markup of a suggestion that inserts or deletes only
 * whitespace. Bracket that whitespace with a noncharacter so Turndown sees
 * text, and have the suggestion rules remove it again.
 */
const SUGGESTION_WHITESPACE_GUARD = '\uFDD5';

function guardWhitespaceOnlySuggestions(html: string): string {
  if (!/<(ins|del)\b/i.test(html)) {
    return html;
  }
  const $ = cheerioParse(html);
  $('ins, del').each((_index, element) => {
    const suggestion = $(element);
    const text = suggestion.text();
    if (text && /^\s+$/.test(text)) {
      suggestion.text(`${SUGGESTION_WHITESPACE_GUARD}${text}${SUGGESTION_WHITESPACE_GUARD}`);
    }
  });
  return $.html();
}

function unguardSuggestionWhitespace(content: string): string {
  return content.replaceAll(SUGGESTION_WHITESPACE_GUARD, '');
}

function turndownToMarkdown(html: string): string {
  return resolveBracketPlaceholders(getTurndown().turndown(html))
}

export function htmlToMarkdown(html: string): string {
  return turndownToMarkdown(guardWhitespaceOnlySuggestions(foldNbspInTextNodes(restoreTexInRenderedMath(html))))
}

export function ckEditorMarkupToMarkdown(markup: string): string {
  // Sanitized CKEditor markup is just html
  return turndownToMarkdown(sanitize(markup))
}

export function markdownToHtmlNoLaTeX(markdown: string): string {
  const id = randomId()
  const renderedMarkdown = getMarkdownIt().render(markdown, {docId: id})
  return trimLeadingAndTrailingWhiteSpace(renderedMarkdown)
}

// Unlike `markdownToHtmlNoLaTeX`, this skips the `markdownItMathjax` markdown-it
// plugin entirely, so `$...$` and `\(...\)` are treated as literal text rather
// than parsed into math tokens. Used by the agent quote-matching path, where
// we want the LaTeX delimiters preserved verbatim in the extracted plaintext
// so they line up with MathNode segments on the document side.
export function markdownToHtmlNoMath(markdown: string): string {
  const id = randomId()
  const renderedMarkdown = getMarkdownItNoMathjax().render(markdown, {docId: id})
  return trimLeadingAndTrailingWhiteSpace(renderedMarkdown)
}

export function markdownToHtml(markdown: string, options?: {
  skipMathjax?: boolean
}): string {
  const html = markdownToHtmlNoLaTeX(markdown)
  if (options?.skipMathjax) {
    return html;
  } else {
    return renderMathInHtml(html)
  }
}

async function ckEditorMarkupToHtml(markup: string, context: ResolverContext, skipMathjax?: boolean): Promise<string> {
  // Sanitized CKEditor markup is just html
  const html = sanitize(markup)
  const trimmedHtml = trimLeadingAndTrailingWhiteSpace(html)
  const hydratedHtml = await handleDialogueHtml(trimmedHtml, context)
  // Render any LaTeX tags we might have in the HTML
  if (skipMathjax) {
    return hydratedHtml;
  } else {
    return renderMathInHtml(hydratedHtml)
  }
}

/**
 * This is mostly a fallback, since we should already be stripping
 * private lexical markup on the client using `getDataWithDiscardedSuggestions`.
 * This doesn't have correct rejection semantics, since it only handles
 * plain insertions/deletions properly and not property changes,
 * which are rendered as `ins` wrappers that would cause the changed
 * element to be deleted here.  This is fine as a last-ditch
 * saving throw but ideally this should be a no-op.
 */
function removePrivateLexicalMarkup(markup: string): string {
  const $ = cheerioParse(markup);

  const insCount = $('ins').length;
  const delCount = $('del').length;
  if (insCount > 0 || delCount > 0) {
    const error = new Error(
      `removePrivateLexicalMarkup: unexpected suggestion markup (${insCount} ins, ${delCount} del). ` +
      `This means dataWithDiscardedSuggestions was not provided by the client, or the client's implementation is incorrect; falling back to lossy server-side stripping.`
    );
    // eslint-disable-next-line no-console
    console.error(error.message);
    captureException(error);
  }

  // Suggested edits leave `ins` and `del` wrappers in the markup, and comments leave `mark` wrapper.
  // We want to remove all the wrappers, and in the case of insertions, delete the content, to prevent
  // leaking any suggested edits that haven't been explicitly accepted to readers.
  $('ins').remove();
  $('del').unwrap();
  $('mark').unwrap();
  return $.html();
}

function lexicalMarkupToHtml(markup: string, context: ResolverContext, skipMathjax?: boolean): string {
  const html = sanitize(markup);
  const trimmedHtml = trimLeadingAndTrailingWhiteSpace(html);
  const strippedHtml = removePrivateLexicalMarkup(trimmedHtml);
  if (skipMathjax) {
    return strippedHtml;
  } else {
    return renderMathInHtml(strippedHtml);
  }
}

export async function extractAndReplaceIframeWidgets(html: string, revisionId: string): Promise<string> {
  const $ = cheerioParse(html);
  const srcdocsToInsert: DbInsertion<DbIframeWidgetSrcdoc>[] = [];

  $('iframe[data-lexical-iframe-widget]').each((_, element) => {
    const iframe = $(element);
    const rawSrcdoc = iframe.attr('srcdoc') ?? '';
    if (!rawSrcdoc) {
      return;
    }
    const srcdoc = cheerioParseDocument(rawSrcdoc).root().find('del').remove().end().html() ?? '';

    const srcdocId = randomId();
    srcdocsToInsert.push({
      _id: srcdocId,
      createdAt: new Date(),
      schemaVersion: 1,
      revisionId,
      html: srcdoc,
    });

    const replacementDiv = $('<div></div>')
      .addClass('iframe-widget')
      .attr('data-iframe-widget-id', srcdocId);
    iframe.replaceWith(replacementDiv);
  });

  if (srcdocsToInsert.length === 0) {
    return html;
  }
  await IframeWidgetSrcdocs.rawInsertMany(srcdocsToInsert);
  return $.html();
}

interface DataToHTMLOptions {
  sanitize?: boolean,
  skipMathjax?: boolean,
}

function htmlToRenderedHtml(html: string, shouldSanitize: boolean, skipMathjax: boolean): string {
  if (!shouldSanitize) {
    return skipMathjax ? html : renderMathInUnsanitizedHtml(html);
  }
  const sanitizedHtml = sanitize(html);
  return skipMathjax ? sanitizedHtml : renderMathInHtml(sanitizedHtml);
}

export async function dataToHTML(data: AnyBecauseTodo, type: string, context: ResolverContext, options?: DataToHTMLOptions) {
  switch (type) {
    case "html":
      return htmlToRenderedHtml(data, !!options?.sanitize, !!options?.skipMathjax);
    case "lexical":
      return lexicalMarkupToHtml(data, context, !!options?.skipMathjax)
    case "ckEditorMarkup":
      return await ckEditorMarkupToHtml(data, context, !!options?.skipMathjax)
    case "draftJS":
      return await draftJSToHtmlWithLatex(data);
    case "markdown":
      return markdownToHtml(data, { skipMathjax: options?.skipMathjax })
    default: throw new Error(`Unrecognized format: ${type}`);
  }
}

export function dataToMarkdown(data: AnyBecauseTodo, type: string) {
  if (!data) return ""
  switch (type) {
    case "markdown": {
      return data
    }
    case "html":
    case "lexical": {
      // Lexical content is stored as HTML
      return htmlToMarkdown(data)
    }
    case "ckEditorMarkup": {
      return ckEditorMarkupToMarkdown(data)
    }
    case "draftJS": {
      try {
        const contentState = convertFromRaw(data);
        const html = draftToHTML(contentState)
        return htmlToMarkdown(html)
      } catch(e) {
        // eslint-disable-next-line no-console
        console.error(e)
      }
      return ""
    }
    default: throw new Error(`Unrecognized format: ${type}`);
  }
}

export async function dataToCkEditor(data: AnyBecauseTodo, type: string) {
  switch (type) {
    case "html":
    case "lexical":
      // Lexical content is stored as HTML
      return sanitize(data);
    case "ckEditorMarkup":
      return data;
    case "draftJS":
      return await draftJSToHtmlWithLatex(data);
    case "markdown":
      return markdownToHtml(data)
    default: throw new Error(`Unrecognized format: ${type}`);
  }
}

/**
 * When we calculate the word count we want to ignore footnotes. There's two syntaxes
 * for footnotes in markdown:
 *
 * ```
 * 1.  ^**[^](#fnreflexzxp4wr9h)**^
 *
 *     The contents of my footnote
 * ```
 *
 * and
 *
 * ```
 * [^1]: The contents of my footnote.
 * ```
 *
 * In both cases, the footnote must start at character 0 on the line. The strategy here
 * is just to find the first place where this occurs and then to ignore to the end of
 * the document.
 *
 * We adopt a similar strategy for ignoring appendices. We find the first header tag that
 * contains the word 'appendix' (case-insensitive), and ignore to the end of the document.
 *
 * This function runs when content is saved, not when it's loaded, so it's not too
 * performance sensitive. On the flip side, updates to this function won't affect
 * existing content (without a migration) until the content is edited and resaved.
 *
 * This involves converting from whatever format the content is in to markdown to do
 * the footnote removal, then to HTML to do the appendix removal, then back to markdown
 * to count the words. Any of these steps can potentially fail (throw an exception).
 * In particular, if the post contains LaTeX which contains syntax errors, that can
 * cause a failure; and there is (currently, 2023-08-21) at least one escaping bug which
 * can cause format conversions to _introduce_ LaTeX syntax errors for later conversion
 * steps to run into. Our strategy for this is to keep a running best estimate, to be
 * returned if any step fails.
 */
export async function dataToWordCount(data: AnyBecauseTodo, type: string, context: ResolverContext) {
  let bestWordCount = 0;

  try {
    // Convert to markdown and count words by splitting spaces
    const dataForCounting = (type === "lexical")
      ? stripIframeWidgetSrcdocs(data)
      : data;
    const markdown = dataToMarkdown(dataForCounting, type) ?? "";
    bestWordCount = markdown.trim().split(/[\s]+/g).length;
    
    // Try to remove footnotes and update the count accordingly
    const withoutFootnotes = markdown
      .split(/^1\. {2}\^\*\*\[\^\]\(#(.|\n)*/m)[0]
      .split(/^\[\^1\]:.*/m)[0];
    
    // Sanity check: if removing footnotes lowered the word count by over 60%, we might
    // have removed too much.
    const wordCountWithoutFootnotes = withoutFootnotes.trim().split(/[\s]+/g).length;
    if (wordCountWithoutFootnotes < bestWordCount*.4) {
      return bestWordCount;
    }
    bestWordCount = wordCountWithoutFootnotes;

    // Convert to HTML and try removing appendixes and collapsible section bodies.
    const htmlWithoutFootnotes = await dataToHTML(withoutFootnotes, "markdown", context, { skipMathjax: true }) ?? "";
    const htmlWithoutFootnotesAndAppendices = htmlWithoutFootnotes
      .split(/<h[1-6]>.*(appendix).*<\/h[1-6]>/i)[0];
    const $ = cheerioParse(htmlWithoutFootnotesAndAppendices);
    $('.detailsBlockContent').remove();
    const markdownWithoutFootnotesAndAppendicesOrCollapsedBodies = dataToMarkdown($.html(), "html");
    bestWordCount = markdownWithoutFootnotesAndAppendicesOrCollapsedBodies.trim().split(/[\s]+/g).length;
  } catch(err) {
    // eslint-disable-next-line no-console
    console.error("Error in dataToWordCount", err)
  }

  return bestWordCount
}

export async function buildRevision({ originalContents, currentUser, dataWithDiscardedSuggestions, context }: {
  originalContents: DbRevision["originalContents"],
  currentUser: DbUser,
  dataWithDiscardedSuggestions?: string,
  context: ResolverContext,
}) {
  return await buildRevisionWithUser({
    originalContents,
    user: currentUser,
    isAdmin: currentUser.isAdmin,
    dataWithDiscardedSuggestions,
    context,
  });
}
export async function buildRevisionWithUser({ originalContents, user, isAdmin, dataWithDiscardedSuggestions, context }: {
  originalContents: DbRevision["originalContents"],
  user: DbUser,
  isAdmin: boolean,
  dataWithDiscardedSuggestions?: string,
  context: ResolverContext,
}) {
  if (!originalContents) throw new Error ("Can't build revision without originalContents")

  const { data, type } = originalContents;
  if (type === "draftJS") throw new Error("Can't build new revisions in draftJS format")
  const readerVisibleData = dataWithDiscardedSuggestions ?? data
  const html = await dataToHTML(readerVisibleData, type, context, { sanitize: !isAdmin || originalContents.type !== "html" })
  const wordCount = await dataToWordCount(readerVisibleData, type, context)

  return {
    html, wordCount, originalContents,
    editedAt: new Date(),
    userId: user._id,
  };
}
