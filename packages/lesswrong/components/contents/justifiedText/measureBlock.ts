import type { BlockMeasurements, InlineContent } from "./paragraphLayout";
import { justifiedFillAttribute, justifiedLeafAttribute, justifiedLineBreakAttribute } from "./justifiedTextStyles";

/**
 * Reads what's in a block of text from the DOM, and measures it. Text is
 * measured with a canvas, which gives the same widths as the browser's
 * layout does and (unlike measuring elements) can be cached by font.
 */

interface FontMeasurements {
  widths: Map<string, number>
  /** The width of `fontProbe`, which changes if the font is rendered with a different typeface than before */
  probeWidth: number
  /** How many times that's happened */
  generation: number
}

const fontProbe = "abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 .,;:!?-'()";
const measurementsByFont = new Map<string, FontMeasurements>();
let canvasContext: CanvasRenderingContext2D|null = null;

function measureWithCanvas(font: string, text: string): number {
  if (!canvasContext) {
    canvasContext = document.createElement("canvas").getContext("2d");
    if (!canvasContext) throw new Error("Unable to create a canvas to measure text with");
  }
  canvasContext.font = font;
  return canvasContext.measureText(text).width;
}

function getFontMeasurements(font: string): FontMeasurements {
  const existing = measurementsByFont.get(font);
  if (existing) return existing;

  const measurements = { widths: new Map<string, number>(), probeWidth: measureWithCanvas(font, fontProbe), generation: 0 };
  measurementsByFont.set(font, measurements);
  return measurements;
}

function measureText(font: string, text: string): number {
  const { widths } = getFontMeasurements(font);
  const cached = widths.get(text);
  if (cached !== undefined) return cached;

  const width = measureWithCanvas(font, text);
  widths.set(text, width);
  return width;
}

/**
 * Forget the measurements made with fonts that now measure differently. For
 * when a web font finishes loading, replacing the fallback font that text
 * was being rendered with.
 */
export function refreshTextMeasurements() {
  for (const [font, measurements] of measurementsByFont) {
    const probeWidth = measureWithCanvas(font, fontProbe);
    if (probeWidth !== measurements.probeWidth) {
      measurements.widths.clear();
      measurements.probeWidth = probeWidth;
      measurements.generation++;
    }
  }
}

function getContentKey(content: InlineContent): string {
  switch (content.type) {
    case "text": {
      const { leafIndex, font, letterSpacing, uppercase, text } = content;
      return `${leafIndex}:${font}:${getFontMeasurements(font).generation}:${letterSpacing}:${uppercase}:${text}`;
    }
    case "object": return `object:${content.width}`;
    case "lineBreak": return `lineBreak:${content.lineBreakIndex}`;
  }
}

/** Identifies everything about a block's measurements that its layout depends on */
export function getMeasurementsKey({ contents, lineWidths, fontSize }: BlockMeasurements): string {
  return [fontSize, lineWidths.rest, ...lineWidths.leading, ...contents.map(getContentKey)].join("\n");
}

/** Elements which are laid out as a single box, whatever their `display` is */
const replacedElementTagNames = new Set([
  "img", "svg", "math", "video", "audio", "canvas", "iframe", "object", "embed", "input", "select", "textarea", "button",
]);

const rightToLeftPattern = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;

function parseLength(length: string): number {
  return parseFloat(length) || 0;
}

/** The width that an inline element's ::before or ::after adds to its line */
function getPseudoElementWidth(element: Element, pseudoElement: "::before"|"::after"): number {
  const style = getComputedStyle(element, pseudoElement);
  if (style.content === "none" || style.content === "normal" || style.display === "none") return 0;
  if (style.position === "absolute" || style.position === "fixed") return 0;

  const quotedText = /^"(.*)"$/.exec(style.content);
  const contentWidth = (style.display === "inline" && quotedText)
    ? measureText(getCanvasFont(style), quotedText[1])
    : parseLength(style.width);
  return contentWidth
    + parseLength(style.marginLeft) + parseLength(style.marginRight)
    + parseLength(style.borderLeftWidth) + parseLength(style.borderRightWidth)
    + parseLength(style.paddingLeft) + parseLength(style.paddingRight);
}

function getCanvasFont(style: CSSStyleDeclaration): string {
  const smallCaps = style.fontVariantCaps === "small-caps" ? "small-caps " : "";
  return `${style.fontStyle} ${smallCaps}${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
}

/** Read a text node that's been wrapped in a leaf element. Returns null if we can't lay it out. */
function readLeaf(leaf: Element): InlineContent|null {
  const style = getComputedStyle(leaf);
  const text = leaf.textContent ?? "";
  // A laid-out block collapses whitespace, which only matters if there's
  // whitespace other than spaces in it and it was supposed to be preserved
  // (as it is in text pasted from Google Docs, which doesn't normally have
  // any). The leaf's own `white-space` is overridden once it's laid out.
  const preservesWhitespace = /pre|break-spaces/.test(getComputedStyle(leaf.parentElement ?? leaf).whiteSpace);
  const hasPreservedLineBreaks = preservesWhitespace && /[\n\t\r\f]/.test(text);
  const hasSupportedTransform = style.textTransform === "none" || style.textTransform === "uppercase";
  if (hasPreservedLineBreaks || !hasSupportedTransform || style.direction !== "ltr" || rightToLeftPattern.test(text)) {
    return null;
  }
  return {
    type: "text",
    leafIndex: Number(leaf.getAttribute(justifiedLeafAttribute)),
    text,
    font: getCanvasFont(style),
    letterSpacing: parseLength(style.letterSpacing),
    uppercase: style.textTransform === "uppercase",
  };
}

/**
 * Append the inline contents of `parent` to `contents`. Returns false if it
 * contains something that we can't lay out (a float, a block).
 */
function readInlineContents(parent: Element, contents: InlineContent[]): boolean {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      // Text that isn't in a leaf was put there by a component, rather than
      // being part of the content. We can't put line ends inside it.
      const range = document.createRange();
      range.selectNodeContents(node);
      contents.push({ type: "object", width: range.getBoundingClientRect().width });
      continue;
    }
    if (!(node instanceof Element) || node.hasAttribute(justifiedFillAttribute)) continue;

    if (node.hasAttribute(justifiedLeafAttribute)) {
      const leaf = readLeaf(node);
      if (!leaf) return false;
      contents.push(leaf);
      continue;
    }

    const tagName = node.tagName.toLowerCase();
    if (tagName === "br") {
      // A <br> that isn't part of the content has nowhere to put a filler
      if (!node.hasAttribute(justifiedLineBreakAttribute)) return false;
      contents.push({ type: "lineBreak", lineBreakIndex: Number(node.getAttribute(justifiedLineBreakAttribute)) });
      continue;
    }

    const style = getComputedStyle(node);
    if (style.display === "none" || style.position === "absolute" || style.position === "fixed") continue;
    if (style.float !== "none") return false;

    const isInlineBox = (style.display === "inline" || style.display === "contents") && !replacedElementTagNames.has(tagName);
    if (isInlineBox) {
      const startWidth = parseLength(style.marginLeft) + parseLength(style.borderLeftWidth) + parseLength(style.paddingLeft)
        + getPseudoElementWidth(node, "::before");
      const endWidth = parseLength(style.marginRight) + parseLength(style.borderRightWidth) + parseLength(style.paddingRight)
        + getPseudoElementWidth(node, "::after");
      if (startWidth !== 0) contents.push({ type: "object", width: startWidth });
      if (!readInlineContents(node, contents)) return false;
      if (endWidth !== 0) contents.push({ type: "object", width: endWidth });
    } else if (style.display.startsWith("inline") || replacedElementTagNames.has(tagName)) {
      const width = node.getBoundingClientRect().width + parseLength(style.marginLeft) + parseLength(style.marginRight);
      contents.push({ type: "object", width });
    } else {
      return false;
    }
  }
  return true;
}

/**
 * Measure a block, for laying out its lines. Returns null if it isn't
 * displayed, or if it contains something that we can't lay out.
 */
export function measureBlock(block: HTMLElement): BlockMeasurements|null {
  const style = getComputedStyle(block);
  if (style.textAlign !== "justify" || style.direction !== "ltr") return null;

  const width = block.clientWidth - parseLength(style.paddingLeft) - parseLength(style.paddingRight);
  if (width <= 0) return null;
  const textIndent = style.textIndent.endsWith("%")
    ? (width * parseLength(style.textIndent)) / 100
    : parseLength(style.textIndent);

  const contents: InlineContent[] = [];
  if (!readInlineContents(block, contents)) return null;

  return {
    contents,
    lineWidths: { leading: textIndent === 0 ? [] : [width - textIndent], rest: width },
    fontSize: parseLength(style.fontSize),
    measureText,
  };
}
