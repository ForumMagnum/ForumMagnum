import { getHyphenationPoints } from "./hyphenation";
import { breakLines, forbiddenBreakPenalty, forcedBreakPenalty, getLineWidth, type BrokenLine, type LineItem, type LineWidths } from "./lineBreaking";

/**
 * Lays out one block of text (a paragraph or list item) as justified lines.
 *
 * We choose where each line ends, but leave it to the browser to space the
 * words out: the block is rendered with a forced line break at each place we
 * chose and no wrapping anywhere else, and the browser's own justification
 * (`text-align-last: justify`, since every line ends in a forced break) then
 * makes each line flush. So the widths measured here only have to be good
 * enough to choose breaks with. The browser can only widen spaces, so the
 * block is rendered with its spaces narrowed by `renderedShrinkEm`, which is
 * the most that a line is ever shrunk by.
 *
 * Lines which shouldn't be stretched (the last line, and lines that end at a
 * <br>) are rendered at their natural spacing, followed by an invisible
 * filler that takes up the rest of the line.
 */

/** A text node of the block ("leaf"), with what's needed to measure it */
export interface InlineText {
  type: "text"
  /** Identifies the leaf among all the leaves of the content it's part of */
  leafIndex: number
  text: string
  /** CSS font shorthand */
  font: string
  letterSpacing: number
  uppercase: boolean
}

/** Something in the line that can't be broken: an image, an equation, an inline element's padding */
export interface InlineObject {
  type: "object"
  width: number
}

/** A <br> */
export interface InlineLineBreak {
  type: "lineBreak"
  /** Identifies the <br> among all of those in the content it's part of */
  lineBreakIndex: number
}

export type InlineContent = InlineText | InlineObject | InlineLineBreak;

export interface BlockMeasurements {
  contents: InlineContent[]
  lineWidths: LineWidths
  fontSize: number
  measureText: (font: string, text: string) => number
}

/** A piece of a leaf's text, as it's rendered once the block has been laid out */
export type LeafPart =
  /** Text within a line. If `natural`, its line is neither stretched nor shrunk. */
  | { type: "text", start: number, end: number, natural: boolean }
  /**
   * The end of a line, and the whitespace between it and the next line,
   * which isn't displayed. If `hyphen`, it's in the middle of a word, and
   * the line ends with a hyphen.
   */
  | { type: "lineBreak", start: number, end: number, hyphen: boolean }

export interface BlockLayout {
  /** How to render each leaf that isn't just rendered as its text */
  leafParts: Map<number, LeafPart[]>
  /** Width of the filler at the end of the block's last line, if it needs one */
  lastLineFill: number|null
  /** Width of the filler before each <br> whose line needs one, by the index of the <br> */
  lineBreakFills: Map<number, number>
}

/** How much the block's spaces are narrowed by when it's rendered */
export const renderedShrinkEm = 0.08;

/**
 * How much the line breaker treats spaces as being able to shrink by. Less
 * than they really can, so that a line still fits if it's a little wider
 * than we measured it as being.
 */
const modeledShrinkEm = 0.065;
/** How much spaces can stretch by before a line counts as loose, as a fraction of their width */
const spaceStretch = 0.5;

/** Limits on how badly spaced a line may be, first without hyphenating words and then with */
const toleranceWithoutHyphenation = 100;
const toleranceWithHyphenation = 200;
/** If neither of those works, lines are treated as having this much extra stretch */
const emergencyStretchEm = 3;

const hyphenPenalty = 50;
const explicitHyphenPenalty = 50;

/**
 * A line that isn't to be stretched is left at its natural spacing only if
 * that leaves it at least this far short of the full width. Otherwise it's
 * rendered like any other line.
 */
const naturalSpacingMargin = 4;
/** How much narrower than the full width a line at its natural spacing and its filler are together */
const fillMargin = 1;

/** A place in a leaf's text at which we can render the end of a line */
interface BreakPlace {
  leafIndex: number
  /** The whitespace in the leaf's text that separates the line from the next one. Empty if they aren't separated by any. */
  start: number
  end: number
  hyphen: boolean
}

interface ParagraphItems {
  items: LineItem[]
  /** For each item, where in the text it is, if it's a place we can render the end of a line */
  breakPlaces: Array<BreakPlace|undefined>
  /**
   * For each forced break, the width of the whitespace before it. It isn't
   * part of the line, unless something (a filler) is rendered after it.
   */
  trailingSpaceWidths: Map<number, number>
}

/** Whitespace (including non-breaking and zero-width spaces), or a word */
const tokenPattern = /([ \t\n\r\f\u00a0\u200b]+)|([^ \t\n\r\f\u00a0\u200b]+)/g;
const whitespacePiecePattern = /[ \t\n\r\f]+|\u00a0|\u200b/g;
const lettersPattern = /[a-zA-Z]+/g;

/**
 * How many spaces a run of whitespace is displayed as, in the middle of a
 * line. Ordinary whitespace collapses into a single space, or into nothing
 * if it follows other whitespace that did; non-breaking spaces don't.
 */
function countDisplayedSpaces(whitespace: string, atCollapsedSpace: boolean): number {
  const pieces = whitespace.match(whitespacePiecePattern) ?? [];
  return pieces.filter((piece, i) => piece === "\u00a0" || (piece !== "\u200b" && !(i === 0 && atCollapsedSpace))).length;
}

/** Offsets within a word after which a line can end without adding a hyphen: after a hyphen between letters, or a dash */
function getExplicitBreakOffsets(word: string): number[] {
  const offsets: number[] = [];
  for (let i = 1; i < word.length - 1; i++) {
    const char = word[i];
    const betweenLetters = /[a-zA-Z]/.test(word[i - 1]) && /[a-zA-Z]/.test(word[i + 1]);
    if ((char === "-" && betweenLetters) || char === "\u2014") {
      offsets.push(i + 1);
    }
  }
  return offsets;
}

function getHyphenationOffsets(word: string): number[] {
  return Array.from(word.matchAll(lettersPattern)).flatMap(match => (
    getHyphenationPoints(match[0]).map(point => match.index + point)
  ));
}

function isDiscardedAtLineEnd(item: LineItem): boolean {
  return item.type === "glue" ? item.stretch !== Infinity : (item.type === "penalty" && item.penalty > forcedBreakPenalty);
}

function isVisibleContent(content: InlineContent): boolean {
  return content.type === "object" || (content.type === "text" && /\S/.test(content.text));
}

/**
 * A <br> at the end of a block, after everything that's visible in it,
 * doesn't start another line. Returns that <br>, if the block has one.
 */
function findTrailingLineBreak(contents: InlineContent[]): InlineLineBreak|null {
  const afterVisibleContent = contents.slice(contents.findLastIndex(isVisibleContent) + 1);
  return afterVisibleContent.findLast((content): content is InlineLineBreak => content.type === "lineBreak") ?? null;
}

/** The line breaker's items for a block, while they're being built */
interface ParagraphItemsBuilder extends ParagraphItems {
  /** Whether we're at the start of a line or just after whitespace, where further whitespace is collapsed */
  atCollapsedSpace: boolean
}

function pushItem(builder: ParagraphItemsBuilder, item: LineItem, place?: BreakPlace) {
  builder.items.push(item);
  builder.breakPlaces.push(place);
}

function endLine(builder: ParagraphItemsBuilder) {
  const { items, breakPlaces, trailingSpaceWidths } = builder;
  // Drop whitespace from the end of the line
  let trailingSpaceWidth = 0;
  for (let last = items[items.length - 1]; last && isDiscardedAtLineEnd(last); last = items[items.length - 1]) {
    trailingSpaceWidth += last.width;
    items.pop();
    breakPlaces.pop();
  }
  // A line needs a box in it, or the glue that fills it out would count as
  // being at the start of the next line, and be dropped
  if (items[items.length - 1]?.type !== "box") {
    pushItem(builder, { type: "box", width: 0 });
  }
  pushItem(builder, { type: "penalty", width: 0, penalty: forbiddenBreakPenalty, flagged: false });
  pushItem(builder, { type: "glue", width: 0, stretch: Infinity, shrink: 0 });
  pushItem(builder, { type: "penalty", width: 0, penalty: forcedBreakPenalty, flagged: false });
  trailingSpaceWidths.set(items.length - 1, trailingSpaceWidth);
  builder.atCollapsedSpace = true;
}

function measureLeafText({ font, letterSpacing, uppercase }: InlineText, text: string, block: BlockMeasurements): number {
  return block.measureText(font, uppercase ? text.toUpperCase() : text) + (letterSpacing * text.length);
}

function addWhitespace(builder: ParagraphItemsBuilder, whitespace: string, place: BreakPlace, leaf: InlineText, block: BlockMeasurements) {
  const spaceWidth = measureLeafText(leaf, " ", block);
  const spaceCount = countDisplayedSpaces(whitespace, builder.atCollapsedSpace);
  const glue: LineItem = {
    type: "glue",
    width: spaceWidth * spaceCount,
    stretch: spaceWidth * spaceStretch * spaceCount,
    shrink: Math.min(modeledShrinkEm * block.fontSize, spaceWidth) * spaceCount,
  };
  // A line can end at whitespace other than non-breaking spaces, unless it
  // would already have ended at the whitespace before it
  const canEndLine = /[^\u00a0]/.test(whitespace) && !builder.atCollapsedSpace;
  if (canEndLine) {
    pushItem(builder, glue, place);
  } else if (spaceCount > 0) {
    // The empty boxes keep the glue from being dropped as whitespace at the
    // start or end of a line, which non-breaking spaces aren't
    pushItem(builder, { type: "box", width: 0 });
    pushItem(builder, { type: "penalty", width: 0, penalty: forbiddenBreakPenalty, flagged: false });
    pushItem(builder, glue);
    pushItem(builder, { type: "box", width: 0 });
  }
  builder.atCollapsedSpace = /[ \t\n\r\f]$/.test(whitespace);
}

function addWord(builder: ParagraphItemsBuilder, word: string, start: number, leaf: InlineText, block: BlockMeasurements, hyphenate: boolean) {
  const explicitBreaks = getExplicitBreakOffsets(word);
  // Like TeX, don't hyphenate the parts of a word that already has a hyphen in it
  const hyphenBreaks = (hyphenate && explicitBreaks.length === 0) ? getHyphenationOffsets(word) : [];
  const hyphen = hyphenBreaks.length > 0;
  const hyphenWidth = hyphen ? measureLeafText(leaf, "-", block) : 0;

  // Measure the pieces as differences between prefixes of the word, so that
  // they add up to the width of the whole word
  let previousWidth = 0;
  for (const offset of [...explicitBreaks, ...hyphenBreaks, word.length]) {
    const width = measureLeafText(leaf, word.slice(0, offset), block);
    pushItem(builder, { type: "box", width: width - previousWidth });
    previousWidth = width;
    if (offset < word.length) {
      pushItem(
        builder,
        { type: "penalty", width: hyphenWidth, penalty: hyphen ? hyphenPenalty : explicitHyphenPenalty, flagged: true },
        { leafIndex: leaf.leafIndex, start: start + offset, end: start + offset, hyphen }
      );
    }
  }
  builder.atCollapsedSpace = false;
}

/**
 * Turn the block's contents into the boxes, glue and penalties that the line
 * breaker works with.
 */
function buildParagraphItems(block: BlockMeasurements, hyphenate: boolean): ParagraphItems {
  const builder: ParagraphItemsBuilder = { items: [], breakPlaces: [], trailingSpaceWidths: new Map(), atCollapsedSpace: true };

  for (const content of block.contents) {
    if (content.type === "lineBreak") {
      endLine(builder);
    } else if (content.type === "object") {
      pushItem(builder, { type: "box", width: content.width });
      builder.atCollapsedSpace = false;
    } else {
      for (const token of content.text.matchAll(tokenPattern)) {
        const start = token.index;
        if (token[1] !== undefined) {
          const place = { leafIndex: content.leafIndex, start, end: start + token[1].length, hyphen: false };
          addWhitespace(builder, token[1], place, content, block);
        } else {
          addWord(builder, token[2], start, content, block, hyphenate);
        }
      }
    }
  }

  endLine(builder);
  return builder;
}

interface BrokenParagraph extends ParagraphItems {
  lines: BrokenLine[]
}

function breakParagraph(block: BlockMeasurements): BrokenParagraph|null {
  const { lineWidths, fontSize } = block;
  const unhyphenated = buildParagraphItems(block, false);
  const unhyphenatedLines = breakLines(unhyphenated.items, { lineWidths, tolerance: toleranceWithoutHyphenation, emergencyStretch: 0 });
  if (unhyphenatedLines) {
    return { ...unhyphenated, lines: unhyphenatedLines };
  }

  const hyphenated = buildParagraphItems(block, true);
  const hyphenatedLines = breakLines(hyphenated.items, { lineWidths, tolerance: toleranceWithHyphenation, emergencyStretch: 0 })
    ?? breakLines(hyphenated.items, { lineWidths, tolerance: toleranceWithHyphenation, emergencyStretch: emergencyStretchEm * fontSize });
  return hyphenatedLines && { ...hyphenated, lines: hyphenatedLines };
}

/** Index of the first box at or after `startIndex`, or `endIndex` if there isn't one before it */
function findFirstBox(items: LineItem[], startIndex: number, endIndex: number): number {
  for (let i = startIndex; i < endIndex; i++) {
    if (items[i].type === "box") return i;
  }
  return endIndex;
}

/** How one line is rendered */
interface RenderedLine {
  /** Where in the text the line ends, if it doesn't end at a <br> or at the end of the block */
  endPlace: BreakPlace|undefined
  /** Whether the line is left at its natural spacing, rather than being stretched to the full width */
  natural: boolean
  hasSpaces: boolean
  /** Width of the filler that follows the line, if it needs one to keep the browser from stretching it */
  fill: number|null
}

function getRenderedLines(paragraph: BrokenParagraph, block: BlockMeasurements): RenderedLine[] {
  const { items, breakPlaces, trailingSpaceWidths, lines } = paragraph;

  return lines.map((line, lineIndex): RenderedLine => {
    const startIndex = lineIndex === 0 ? 0 : lines[lineIndex - 1].endIndex + 1;
    const endItem = items[line.endIndex];
    // Glue and penalties at the start of a line aren't part of it
    const lineItems = items.slice(findFirstBox(items, startIndex, line.endIndex), line.endIndex);

    const naturalWidth = lineItems.reduce((sum, item) => sum + (item.type === "penalty" ? 0 : item.width), 0)
      + (endItem.type === "penalty" ? endItem.width : 0);
    const hasSpaces = lineItems.some(item => item.type === "glue" && item.width > 0);

    const available = getLineWidth(block.lineWidths, lineIndex);
    const endsParagraph = endItem.type === "penalty" && endItem.penalty <= forcedBreakPenalty;
    const natural = endsParagraph && available - naturalWidth >= naturalSpacingMargin;
    return {
      endPlace: breakPlaces[line.endIndex],
      natural,
      hasSpaces,
      // A line with no spaces in it can't be stretched
      fill: (natural && hasSpaces)
        ? Math.max(0, available - naturalWidth - (trailingSpaceWidths.get(line.endIndex) ?? 0) - fillMargin)
        : null,
    };
  });
}

/** The places in a leaf at which the lines from `firstLineIndex` on end, up to the first one that ends outside it */
function getLineEndsInLeaf(leafIndex: number, lines: RenderedLine[], firstLineIndex: number): BreakPlace[] {
  const lineEnds: BreakPlace[] = [];
  for (let place = lines[firstLineIndex].endPlace; place?.leafIndex === leafIndex; place = lines[firstLineIndex + lineEnds.length].endPlace) {
    lineEnds.push(place);
  }
  return lineEnds;
}

/** How to render a leaf whose text starts on the line `firstLineIndex` */
function getLeafParts(leaf: InlineText, lines: RenderedLine[], firstLineIndex: number): LeafPart[] {
  const lineEnds = getLineEndsInLeaf(leaf.leafIndex, lines, firstLineIndex);
  const textStarts = [0, ...lineEnds.map(lineEnd => lineEnd.end)];

  return textStarts.flatMap((start, i): LeafPart[] => {
    const lineEnd = lineEnds.at(i);
    const end = lineEnd ? lineEnd.start : leaf.text.length;
    const textParts: LeafPart[] = end > start ? [{ type: "text", start, end, natural: lines[firstLineIndex + i].natural }] : [];
    return lineEnd
      ? [...textParts, { type: "lineBreak", start: lineEnd.start, end: lineEnd.end, hyphen: lineEnd.hyphen }]
      : textParts;
  });
}

/**
 * Work out how to render a block as justified lines. Returns null if it
 * should be left to the browser: if it's a single line that we wouldn't
 * render any differently, or if there's no acceptable way to break it (eg
 * because it contains a word that's longer than a line, which the browser
 * will break in the middle).
 */
export function layOutBlock(measurements: BlockMeasurements): BlockLayout|null {
  const trailingLineBreak = findTrailingLineBreak(measurements.contents);
  const block = { ...measurements, contents: measurements.contents.filter(content => content !== trailingLineBreak) };
  const paragraph = breakParagraph(block);
  if (!paragraph) return null;

  const lines = getRenderedLines(paragraph, block);
  if (lines.length === 1 && (lines[0].natural || !lines[0].hasSpaces)) return null;

  const leafParts = new Map<number, LeafPart[]>();
  const lineBreakFills = new Map<number, number>();
  let lineIndex = 0;
  for (const content of block.contents) {
    if (content.type === "lineBreak") {
      const fill = lines[lineIndex].fill;
      if (fill !== null) {
        lineBreakFills.set(content.lineBreakIndex, fill);
      }
      lineIndex++;
    } else if (content.type === "text") {
      const parts = getLeafParts(content, lines, lineIndex);
      const isPlainText = parts.length <= 1 && parts.every(part => part.type === "text" && !part.natural);
      if (!isPlainText) {
        leafParts.set(content.leafIndex, parts);
      }
      lineIndex += parts.filter(part => part.type === "lineBreak").length;
    }
  }

  // The last line's filler goes at the end of the block, unless the block
  // ends with a <br>, in which case the end of the block isn't on the last
  // line, and the filler goes before the <br>
  const lastLineFill = lines[lines.length - 1].fill;
  if (trailingLineBreak && lastLineFill !== null) {
    lineBreakFills.set(trailingLineBreak.lineBreakIndex, lastLineFill);
  }

  return { leafParts, lastLineFill: trailingLineBreak ? null : lastLineFill, lineBreakFills };
}
