import type { LineWidths } from "./lineBreaking";
import type { BlockLayout } from "./paragraphLayout";
import { justifiedBlockAttribute, justifiedLinesAttribute, justifiedStaleAttribute } from "./justifiedTextStyles";
import { getGeneratedBoxStyle, getGeneratedBoxWidth, parseLength, replacedElementTagNames } from "./measureBlock";

/**
 * Goes through a piece of content to find the blocks that are set as
 * justified text and the floats that their lines are beside, and works out
 * how wide each line of each block is, for laying it out.
 *
 * Which of a block's lines are beside a float depends on where the block is,
 * which depends on how many lines the blocks above it have, which is what's
 * being chosen. So the content is gone through in document order, and each
 * block and float is taken to be where it will be once the blocks before it
 * are rendered with the lines chosen for them, rather than where it is now.
 * That's only a prediction: it takes every line to be the same height, and
 * everything to move down with what's before it, which something that has
 * to stay below a float (`clear`) doesn't. Whoever lays out the content does
 * it again once it's been rendered, which finds where the prediction was
 * wrong (see useJustifiedLayouts).
 */

/** A float: an element that is one, or whose ::before is one */
export interface FloatSource {
  element: Element
  isGenerated: boolean
}

type FloatSide = "left"|"right";

/** The margin box of a float, in viewport coordinates */
export interface FloatBox {
  side: FloatSide
  left: number
  right: number
  top: number
  bottom: number
}

/**
 * Lays out a block, given its computed style, the widths of its lines, and
 * how many of the content's floats come before it. Returns null if the block
 * is to be left as the browser renders it.
 */
type BlockLayOutFunction = (block: HTMLElement, style: CSSStyleDeclaration, lineWidths: LineWidths, floatsBefore: number) => BlockLayout|null;

interface LaidOutBlock {
  block: HTMLElement
  layout: BlockLayout
}

interface ContentWalk {
  layOutBlock: BlockLayOutFunction
  /** Whether the browser is wrapping the text of all of the content, rather than rendering the lines chosen for it */
  isStale: boolean
  laidOutBlocks: LaidOutBlock[]
  /** The floats found so far, and where each will be */
  floatSources: FloatSource[]
  floatBoxes: FloatBox[]
  /** How much further down than it is now the content at this point will be */
  shift: number
}

/**
 * Elements that aren't looked inside, for justified blocks or for floats:
 * what's laid out as a single box, and code and equations, which can be made
 * of thousands of elements.
 */
const selfContainedTagNames = new Set([...replacedElementTagNames, "pre", "mjx-container"]);

/**
 * A line counts as beside a float only if they overlap by more than this,
 * so that a float which ends exactly where a line starts isn't beside it
 * because of a rounding error.
 */
const lineBoundaryTolerance = 0.01;
/**
 * Browsers round line heights (older versions of WebKit, down to a whole
 * pixel), so a block's lines can be nearly this much closer together than
 * its line height.
 */
const maxLineHeightRounding = 1;

/**
 * A block with more of its lines than this beside floats is left to the
 * browser. The line breaker gets slower the more lines there are whose
 * widths differ from those of the lines after them: breaking a block of
 * ten thousand words takes ten times as long with this many as with none.
 * A widget of the greatest height that one can have is beside fewer.
 */
const maxLinesBesideFloats = 300;

let areFloatEdgesWholePixels: boolean|null = null;

/**
 * Whether the browser takes a float that comes before a block to start and
 * end at whole pixels down from the top of the block's border box, when it's
 * deciding which of the block's lines are beside the float. WebKit does.
 * That makes a float which reaches half a pixel below the top of a line not
 * be beside that line, which is what this checks.
 */
function getAreFloatEdgesWholePixels(): boolean {
  if (areFloatEdgesWholePixels === null) {
    const probe = document.createElement("div");
    const float = document.createElement("div");
    const block = document.createElement("div");
    const secondLine = document.createElement("span");
    Object.assign(probe.style, {
      position: "absolute", visibility: "hidden", top: "0", left: "0", width: "100px",
      font: "10px/20px serif", textAlign: "left", direction: "ltr", whiteSpace: "nowrap",
    });
    Object.assign(float.style, { float: "left", width: "50px", height: "20.5px" });
    secondLine.textContent = "x";
    block.append("x", document.createElement("br"), secondLine);
    probe.append(float, block);
    document.body.append(probe);
    const secondLineIndent = secondLine.getBoundingClientRect().left - probe.getBoundingClientRect().left;
    probe.remove();
    areFloatEdgesWholePixels = secondLineIndent < 25;
  }
  return areFloatEdgesWholePixels;
}

/**
 * How far below the top of a block's first line the browser takes an edge of
 * a float to be, when it's `offset` below it. `topInset` is how far the
 * first line is below the top of the block's border box.
 */
function getFloatEdgeOffset(offset: number, topInset: number): number {
  return getAreFloatEdgesWholePixels() ? Math.floor(offset + topInset + lineBoundaryTolerance) - topInset : offset;
}

interface ContentBox {
  left: number
  right: number
  top: number
  height: number
  /** How far the content box's top is below the border box's */
  topInset: number
}

function getContentBox(element: Element, style: CSSStyleDeclaration): ContentBox {
  const box = element.getBoundingClientRect();
  const topInset = parseLength(style.borderTopWidth) + parseLength(style.paddingTop);
  const top = box.top + topInset;
  const bottom = box.bottom - parseLength(style.borderBottomWidth) - parseLength(style.paddingBottom);
  return {
    left: box.left + parseLength(style.borderLeftWidth) + parseLength(style.paddingLeft),
    right: box.right - parseLength(style.borderRightWidth) - parseLength(style.paddingRight),
    top,
    height: bottom - top,
    topInset,
  };
}

/** The side that a float with this value of `float` is on. Only blocks that are left to right are laid out. */
function getFloatSide(float: string): FloatSide {
  return (float === "right" || float === "inline-end") ? "right" : "left";
}

/** Where an element that's a float is, `shift` below where it is now. Null if it isn't a float. */
function getElementFloatBox(element: Element, style: CSSStyleDeclaration, shift: number): FloatBox|null {
  if (style.float === "none" || style.display === "none" || !element.isConnected) return null;
  const box = element.getBoundingClientRect();
  return {
    side: getFloatSide(style.float),
    left: box.left - parseLength(style.marginLeft),
    right: box.right + parseLength(style.marginRight),
    top: box.top - parseLength(style.marginTop) + shift,
    bottom: box.bottom + parseLength(style.marginBottom) + shift,
  };
}

/**
 * Where the float that an element generates as its ::before is, `shift`
 * below where it is now. Null if it doesn't generate one. Generated content
 * has no geometry to read, so this goes by its style, and by a float that
 * starts an element being in a top corner of the element's content box,
 * beside any floats that are already there.
 */
function getGeneratedFloatBox(element: Element, style: CSSStyleDeclaration, earlierFloats: FloatBox[], shift: number): FloatBox|null {
  const floatStyle = getGeneratedBoxStyle(element, "::before");
  if (!floatStyle || floatStyle.float === "none" || !element.isConnected) return null;

  const contentBox = getContentBox(element, style);
  const edgeHeight = parseLength(floatStyle.borderTopWidth) + parseLength(floatStyle.borderBottomWidth)
    + parseLength(floatStyle.paddingTop) + parseLength(floatStyle.paddingBottom);
  const width = getGeneratedBoxWidth(floatStyle) + parseLength(floatStyle.marginLeft) + parseLength(floatStyle.marginRight);
  const height = parseLength(floatStyle.height) + (floatStyle.boxSizing === "border-box" ? 0 : edgeHeight)
    + parseLength(floatStyle.marginTop) + parseLength(floatStyle.marginBottom);

  const side = getFloatSide(floatStyle.float);
  const top = contentBox.top + shift;
  const bottom = top + height;
  const floatsBeside = earlierFloats.filter(float => float.side === side && float.top < bottom && float.bottom > top);
  if (side === "left") {
    const left = Math.max(contentBox.left, ...floatsBeside.map(float => float.right));
    return { side, left, right: left + width, top, bottom };
  }
  const right = Math.min(contentBox.right, ...floatsBeside.map(float => float.left));
  return { side, left: right - width, right, top, bottom };
}

/**
 * Where each of some floats is now. The result has an entry for each of
 * `sources`, which is null if it's no longer a float.
 */
export function getFloatBoxes(sources: FloatSource[]): Array<FloatBox|null> {
  return sources.reduce<Array<FloatBox|null>>((boxes, { element, isGenerated }) => {
    const style = getComputedStyle(element);
    const earlierFloats = boxes.filter(box => box !== null);
    const box = isGenerated ? getGeneratedFloatBox(element, style, earlierFloats, 0) : getElementFloatBox(element, style, 0);
    return [...boxes, box];
  }, []);
}

/** The lines of a block, as it's rendered now */
interface RenderedLines {
  /** The edges of the block's content box, which are where a line that isn't beside a float starts and ends */
  left: number
  right: number
  /** The top of the first line, and how far that is below the top of the block's border box */
  top: number
  topInset: number
  count: number
  /** How far the top of each line is below the top of the one before */
  pitch: number
  /** How tall each line's box is. More than `pitch`, in browsers that round the one down but not the other. */
  lineHeight: number
}

/**
 * Read the lines of a block as it's rendered now. If it's rendered with
 * lines that we chose, we know how many there are. Otherwise that goes by
 * its height, which is wrong if some of its lines are taller than others.
 * Returns null if it doesn't have a line height in pixels (it's `normal`).
 */
function getRenderedLines(block: HTMLElement, style: CSSStyleDeclaration, isContentStale: boolean): RenderedLines|null {
  const lineHeight = parseLength(style.lineHeight);
  if (lineHeight === 0) return null;

  const { left, right, top, height, topInset } = getContentBox(block, style);
  const isRenderedAsLaidOut = block.hasAttribute(justifiedLinesAttribute) && !block.hasAttribute(justifiedStaleAttribute) && !isContentStale;
  const count = isRenderedAsLaidOut
    ? Number(block.getAttribute(justifiedLinesAttribute))
    : Math.max(1, Math.round(height / lineHeight));
  const measuredPitch = height / count;
  const pitch = Math.abs(measuredPitch - lineHeight) < maxLineHeightRounding ? measuredPitch : lineHeight;
  return { left, right, top, topInset, count, pitch, lineHeight };
}

/** The lines of a block that a float is beside, and how much of their width it takes up */
interface FloatBesideLines {
  side: FloatSide
  inset: number
  firstLine: number
  /** The first line after `firstLine` that it isn't beside */
  endLine: number
}

/** Which of a block's lines a float is beside, if the top of the block's first line is at `top` */
function getFloatBesideLines(float: FloatBox, lines: RenderedLines, top: number): FloatBesideLines|null {
  const floatTop = getFloatEdgeOffset(float.top - top, lines.topInset);
  const floatBottom = getFloatEdgeOffset(float.bottom - top, lines.topInset);
  const firstLine = Math.max(0, Math.floor((floatTop - lines.lineHeight + lineBoundaryTolerance) / lines.pitch) + 1);
  const endLine = Math.ceil((floatBottom - lineBoundaryTolerance) / lines.pitch);
  const isBeside = float.left < lines.right && float.right > lines.left && endLine > firstLine;
  if (!isBeside) return null;
  const inset = float.side === "left" ? float.right - lines.left : lines.right - float.left;
  return { side: float.side, inset, firstLine, endLine };
}

function getInsetOnSide(floats: FloatBesideLines[], side: FloatSide, lineIndex: number): number {
  const insets = floats.filter(float => float.side === side && float.firstLine <= lineIndex && lineIndex < float.endLine).map(float => float.inset);
  return Math.max(0, ...insets);
}

/** A width that doesn't depend on how far the page is scrolled, which the coordinates it was worked out from do */
function roundWidth(width: number): number {
  return Math.round(width * 100) / 100;
}

interface BlockLines {
  lineWidths: LineWidths
  /** Null if no floats come before the block, in which case its lines aren't needed */
  rendered: RenderedLines|null
}

/**
 * The widths of a block's lines, if the block is `shift` below where it is
 * now and `floats` are the floats before it. Returns null if we can't lay it
 * out, can't tell which of its lines are beside a float, or too many are.
 */
function getBlockLines(block: HTMLElement, style: CSSStyleDeclaration, floats: FloatBox[], shift: number, isContentStale: boolean): BlockLines|null {
  if (style.textAlign !== "justify" || style.direction !== "ltr") return null;

  const width = block.clientWidth - parseLength(style.paddingLeft) - parseLength(style.paddingRight);
  if (width <= 0) return null;
  const textIndent = style.textIndent.endsWith("%")
    ? (width * parseLength(style.textIndent)) / 100
    : parseLength(style.textIndent);

  if (floats.length === 0) {
    return { lineWidths: { leading: textIndent === 0 ? [] : [width - textIndent], rest: width }, rendered: null };
  }
  const rendered = getRenderedLines(block, style, isContentStale);
  if (!rendered) return null;

  const floatsBeside = floats.flatMap(float => getFloatBesideLines(float, rendered, rendered.top + shift) ?? []);
  const leadingLineCount = Math.max(textIndent === 0 ? 0 : 1, ...floatsBeside.map(float => float.endLine));
  if (leadingLineCount > maxLinesBesideFloats) return null;
  const leading = Array.from({ length: leadingLineCount }, (_, lineIndex) => roundWidth(
    width - (lineIndex === 0 ? textIndent : 0) - getInsetOnSide(floatsBeside, "left", lineIndex) - getInsetOnSide(floatsBeside, "right", lineIndex)
  ));
  return { lineWidths: { leading, rest: width }, rendered };
}

/**
 * The widths of a block's lines as things are now, given where the floats
 * before it are. Returns null if they can't be worked out.
 */
export function getCurrentLineWidths(block: HTMLElement, floats: FloatBox[]): LineWidths|null {
  return getBlockLines(block, getComputedStyle(block), floats, 0, false)?.lineWidths ?? null;
}

function addFloat(walk: ContentWalk, source: FloatSource, box: FloatBox) {
  walk.floatSources.push(source);
  walk.floatBoxes.push(box);
}

/** Returns whether the block is going to be rendered with lines chosen for it */
function visitJustifiedBlock(block: HTMLElement, style: CSSStyleDeclaration, walk: ContentWalk): boolean {
  const lines = getBlockLines(block, style, walk.floatBoxes, walk.shift, walk.isStale);
  if (!lines) return false;
  const layout = walk.layOutBlock(block, style, lines.lineWidths, walk.floatBoxes.length);
  if (!layout) return false;
  walk.laidOutBlocks.push({ block, layout });
  if (lines.rendered) {
    walk.shift += (layout.lineCount - lines.rendered.count) * lines.rendered.pitch;
  }
  return true;
}

function visitChildren(parent: Element, walk: ContentWalk) {
  for (let child = parent.firstElementChild; child; child = child.nextElementSibling) {
    visitElement(child, walk);
  }
}

function visitElement(element: Element, walk: ContentWalk) {
  const style = getComputedStyle(element);
  if (style.display === "none") return;

  const isOutOfFlow = style.float !== "none" || style.position === "absolute" || style.position === "fixed";
  const shiftBefore = walk.shift;

  const generatedFloat = getGeneratedFloatBox(element, style, walk.floatBoxes, shiftBefore);
  if (generatedFloat) {
    addFloat(walk, { element, isGenerated: true }, generatedFloat);
  }

  // A block that isn't going to be laid out might have floats in it, like any other element
  const isLaidOutBlock = element instanceof HTMLElement && element.hasAttribute(justifiedBlockAttribute)
    && visitJustifiedBlock(element, style, walk);
  if (!isLaidOutBlock && !selfContainedTagNames.has(element.tagName.toLowerCase())) {
    visitChildren(element, walk);
  }

  // The element doesn't count as a float until here, so that it's not one that the blocks inside it are beside
  const floatBox = getElementFloatBox(element, style, shiftBefore);
  if (floatBox) {
    addFloat(walk, { element, isGenerated: false }, { ...floatBox, bottom: floatBox.bottom + (walk.shift - shiftBefore) });
  }
  // What's in it getting taller doesn't move what's after it
  if (isOutOfFlow) {
    walk.shift = shiftBefore;
  }
}

interface LaidOutBlocks {
  laidOutBlocks: LaidOutBlock[]
  /** The floats inside the root, in document order */
  floats: FloatSource[]
}

/**
 * Lay out the blocks inside `root` that are marked as justified blocks, in
 * document order, by calling `layOutBlock` for each of them that can be laid
 * out with the widths of its lines.
 */
export function layOutJustifiedBlocks(root: HTMLElement, layOutBlock: BlockLayOutFunction): LaidOutBlocks {
  const walk: ContentWalk = {
    layOutBlock,
    isStale: root.hasAttribute(justifiedStaleAttribute),
    laidOutBlocks: [],
    floatSources: [],
    floatBoxes: [],
    shift: 0,
  };
  visitChildren(root, walk);
  return { laidOutBlocks: walk.laidOutBlocks, floats: walk.floatSources };
}
