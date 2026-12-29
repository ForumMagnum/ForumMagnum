import clamp from "lodash/clamp";
import groupBy from "lodash/groupBy";
import isEqual from "lodash/isEqual";
import sortBy from "lodash/sortBy";
import uniq from "lodash/uniq";
import { getLinkedom } from "@/server/utils/wrapLinkedom";
import {
  extractNarrationBlocks,
  footnoteItemSelector,
  footnoteReferenceSelector,
  getBlockElement,
  getPieceNode,
  getPieceSourceEnd,
  isElementNode,
  isRenderedPiece,
  isTextNode,
  type NarrationDomBlock,
  type NarrationImageBlock,
  type NarrationMathPiece,
  type NarrationOmittedKind,
  type NarrationPiece,
  type NarrationRenderedPiece,
  type NarrationTableRowBlock,
  type NarrationTextBlock,
} from "@/lib/narration/narrationBlocks";
import {
  NARRATION_BLOCK_SEPARATOR,
  type NarrationScript,
  type NarrationScriptBlock,
  type NarrationSpan,
} from "@/lib/narration/narrationTypes";
import { describeImages } from "./imageDescriptions";
import { verbalizeEquations } from "./mathVerbalization";
import { verbalizeTables } from "./tableVerbalization";

/**
 * Scripts are stored and reused, so this must be increased whenever a change
 * here (or to extractNarrationBlocks, or to the prompts for reading equations,
 * tables and images) would change the script made for a given post.
 */
export const NARRATION_PREPROCESSOR_VERSION = 6;

/** The first segment is short, so that playback can start soon after it's requested */
const FIRST_SEGMENT_TARGET_CHARACTERS = 600;
const SEGMENT_TARGET_CHARACTERS = 2400;
/**
 * How many times the length of the segment before it a segment can be, until
 * segments reach their full size. A segment's audio is requested when the one
 * before it is about to play, so it has to be generated in the time that one
 * takes to play, and at the player's fastest speed, playing a segment only
 * takes about twice as long as generating it. (Going straight from a short
 * first segment to a full-size second one left listeners waiting for the
 * second.) The second segment can grow by more, because it's requested along
 * with the first, and so also has the time the first takes to generate.
 */
const SECOND_SEGMENT_GROWTH_FACTOR = 3;
const SEGMENT_GROWTH_FACTOR = 1.75;
/** Under the smallest per-request limit among ElevenLabs' models (5,000 characters, for eleven_v3) */
const BLOCK_MAX_CHARACTERS = 4500;
const MATH_CONTEXT_CHARACTERS = 300;
/** How much of the text next to a table or an image is given to the model that writes its reading */
const SURROUNDING_TEXT_CHARACTERS = 500;

const omittedBlockAnnouncements: Record<NarrationOmittedKind, string> = {
  code: "Code block omitted.",
  spoiler: "Spoiler omitted.",
  embed: "Embedded content omitted.",
};

const pronunciationAliases: Array<{ pattern: RegExp, speech: string }> = [
  { pattern: /\be\.g\./gi, speech: "for example" },
  { pattern: /\bi\.e\./gi, speech: "that is" },
  { pattern: /\bvs\.?(?=\s)/gi, speech: "versus" },
];

const strikethroughSelector = "s, del, strike";
const STRIKETHROUGH_START = "(crossed out: ";
const STRIKETHROUGH_END = " end crossed out)";

const urlPattern = /\bhttps?:\/\/\S+/g;
const letterOrDigitPattern = /[\p{L}\p{N}]/u;
const endsWithPunctuationPattern = /[.!?:;,…—]["'”’)\]]*$/;
const sentenceBreakPattern = /[.!?]["'”’)\]]*\s+/g;
const wordBreakPattern = /\s+/g;

export interface NarrationDocumentInfo {
  /** What's said before the document itself, to tell listeners what they're about to hear */
  introduction: string
  /** The title of the post that the document is, or is a comment on. Empty for a comment that isn't on a post. */
  postTitle: string
}

export interface NarrationSegmentPlan {
  startBlockIndex: number
  endBlockIndex: number
  characterCount: number
}

export interface BuiltNarrationScript {
  script: NarrationScript
  segments: NarrationSegmentPlan[]
}

/** A script that was made earlier for the same document, before it was edited, with the HTML that it was made from */
export interface PreviousNarration extends BuiltNarrationScript {
  html: string
}

interface SpeechText {
  speech: string
  spans: NarrationSpan[]
}

interface SourceRange {
  sourceStart: number
  sourceEnd: number
}

interface SourceReplacement extends SourceRange {
  speech: string
}

interface FootnoteInfo {
  id: string
  number: number
}

interface BlockContext {
  isHeading: boolean
  footnote: FootnoteInfo|null
  listNumber: number|null
  /** The blockquote that starts the quotation that the block is in */
  quote: Element|null
}

interface GeneratedReadings {
  equations: Map<NarrationMathPiece, string>
  tableRows: Map<NarrationTableRowBlock, string>
  images: Map<NarrationImageBlock, string>
}

/**
 * What was said for the equations and tables of the document before it was
 * edited. Models write those readings, and don't write the same thing every
 * time, so they're kept for what hasn't changed: a new reading would need new
 * audio.
 */
interface PreviousReadings {
  /** The readings of a text block's equations, in order, by the block's fingerprint */
  equations: Map<string, string[]>
  /** The readings of a table's rows, by the table's key (see getTableKey) */
  tables: Map<string, string[]>
}

interface DocumentBlockDraft {
  documentIndex: number
  fingerprint: string
  speechText: SpeechText
  context: BlockContext
  referencedFootnoteIds: string[]
}

interface PlaybackBlock {
  block: NarrationScriptBlock
  startsSection: boolean
}

const emptySpeechText: SpeechText = { speech: "", spans: [] };

function isMathPiece(piece: NarrationPiece): piece is NarrationMathPiece {
  return piece.type === "math";
}

function isTextBlock(block: NarrationDomBlock): block is NarrationTextBlock {
  return block.type === "text";
}

function isTableRowBlock(block: NarrationDomBlock): block is NarrationTableRowBlock {
  return block.type === "tableRow";
}

function isImageBlock(block: NarrationDomBlock): block is NarrationImageBlock {
  return block.type === "image";
}

function getOutermostBlockquote(element: Element): Element|null {
  const quote = element.closest("blockquote");
  if (!quote) {
    return null;
  }
  return (quote.parentElement && getOutermostBlockquote(quote.parentElement)) ?? quote;
}

function getPreviousSiblingIgnoringWhitespace(node: Node): Node|null {
  const previous = node.previousSibling;
  const isWhitespace = !!previous && isTextNode(previous) && previous.data.trim().length === 0;
  return isWhitespace ? getPreviousSiblingIgnoringWhitespace(previous) : previous;
}

function getFirstBlockquoteOfRun(quote: Element): Element {
  const previous = getPreviousSiblingIgnoringWhitespace(quote);
  const previousIsBlockquote = !!previous && isElementNode(previous) && previous.tagName.toLowerCase() === "blockquote";
  return previousIsBlockquote ? getFirstBlockquoteOfRun(previous) : quote;
}

/**
 * Identifies the quotation that an element is in by the blockquote that the
 * quotation starts with. A quotation of several paragraphs is often stored as
 * a blockquote for each paragraph. Blockquotes with nothing between them look
 * like one quotation on the page, so they're one quotation here too, rather
 * than each being announced as a quotation of its own.
 */
function getQuotationStart(element: Element): Element|null {
  const outermostBlockquote = getOutermostBlockquote(element);
  return outermostBlockquote && getFirstBlockquoteOfRun(outermostBlockquote);
}

function getOrderedListNumber(listItem: Element): number|null {
  const list = listItem.parentElement;
  if (!list || list.tagName.toLowerCase() !== "ol") {
    return null;
  }
  const start = parseInt(list.getAttribute("start") ?? "1");
  const listItems = Array.from(list.children).filter(child => child.tagName.toLowerCase() === "li");
  return (Number.isNaN(start) ? 1 : start) + listItems.indexOf(listItem);
}

function getFootnoteInfo(footnoteItem: Element, footnoteItems: Element[]): FootnoteInfo|null {
  const id = footnoteItem.getAttribute("data-footnote-id");
  if (!id) {
    return null;
  }
  const indexAttribute = parseInt(footnoteItem.getAttribute("data-footnote-index") ?? "");
  return {
    id,
    number: Number.isNaN(indexAttribute) ? footnoteItems.indexOf(footnoteItem) + 1 : indexAttribute,
  };
}

function getBlockContexts(domBlocks: NarrationDomBlock[], root: Element): BlockContext[] {
  const footnoteItems = Array.from(root.querySelectorAll(footnoteItemSelector));
  const elements = domBlocks.map(getBlockElement);
  const listItems = elements.map(element => element.closest("li"));

  return elements.map((element, i) => {
    const footnoteItem = element.closest(footnoteItemSelector);
    const footnote = footnoteItem ? getFootnoteInfo(footnoteItem, footnoteItems) : null;
    const listItem = listItems[i];
    const isFirstBlockOfListItem = !!listItem && listItems.indexOf(listItem) === i;
    return {
      isHeading: !!element.closest("h1, h2, h3, h4, h5, h6"),
      footnote,
      listNumber: (listItem && isFirstBlockOfListItem && !footnoteItem) ? getOrderedListNumber(listItem) : null,
      quote: getQuotationStart(element),
    };
  });
}

function getUrlReplacements(match: RegExpExecArray): SourceReplacement[] {
  const url = match[0].replace(/[.,;:!?)\]]+$/, "");
  if (!URL.canParse(url)) {
    return [];
  }
  return [{
    sourceStart: match.index,
    sourceEnd: match.index + url.length,
    speech: new URL(url).hostname.replace(/^www\./, ""),
  }];
}

function matchCapitalization(speech: string, original: string): string {
  const isCapitalized = original[0] !== original[0].toLowerCase();
  return isCapitalized ? `${speech[0].toUpperCase()}${speech.slice(1)}` : speech;
}

function findPatternReplacements(sourceText: string): SourceReplacement[] {
  const aliasReplacements = pronunciationAliases.flatMap(({ pattern, speech }) =>
    Array.from(sourceText.matchAll(pattern), match => ({
      sourceStart: match.index,
      sourceEnd: match.index + match[0].length,
      speech: matchCapitalization(speech, match[0]),
    }))
  );
  const urlReplacements = Array.from(sourceText.matchAll(urlPattern)).flatMap(getUrlReplacements);
  return [...aliasReplacements, ...urlReplacements];
}

/**
 * A footnote marker is sometimes all that separates two sentences. With the
 * marker left out they would run together ("...for a long time.But for..."),
 * so a space is spoken where it was.
 */
function findFootnoteMarkerGaps(block: NarrationTextBlock): SourceReplacement[] {
  const { sourceText } = block;
  const markerPositions = block.pieces.flatMap(piece => piece.type === "footnoteRef" ? [piece.sourceStart] : []);
  const gapPositions = markerPositions.filter(position =>
    position > 0
    && position < sourceText.length
    && sourceText[position - 1] !== " "
    && letterOrDigitPattern.test(sourceText[position])
  );
  return uniq(gapPositions).map(position => ({ sourceStart: position, sourceEnd: position, speech: " " }));
}

function isStruckThrough(piece: NarrationRenderedPiece): boolean {
  return !!getPieceNode(piece).parentElement?.closest(strikethroughSelector);
}

function trimSourceRange(sourceText: string, { sourceStart, sourceEnd }: SourceRange): SourceRange {
  const text = sourceText.slice(sourceStart, sourceEnd);
  return {
    sourceStart: sourceStart + text.length - text.trimStart().length,
    sourceEnd: sourceEnd - text.length + text.trimEnd().length,
  };
}

/**
 * The parts of a block's text that are crossed out. Crossed-out text is often
 * stored as several elements in a row (when there's a link or a footnote
 * marker inside it, for example). Those look like one crossing-out on the
 * page, so they're one range here. Crossed-out text with nothing in it to
 * say isn't included: a row of crossed-out spaces gets used as a dividing line.
 */
function findStruckRanges({ sourceText, pieces }: NarrationTextBlock): SourceRange[] {
  const struckPieceRanges = pieces.filter(isRenderedPiece).filter(isStruckThrough).map(
    (piece): SourceRange => ({ sourceStart: piece.sourceStart, sourceEnd: getPieceSourceEnd(piece) })
  );
  const struckRanges = struckPieceRanges.reduce<SourceRange[]>((merged, range) => {
    const previous = merged.at(-1);
    const continuesPrevious = !!previous && sourceText.slice(previous.sourceEnd, range.sourceStart).trim().length === 0;
    return continuesPrevious
      ? [...merged.slice(0, -1), { sourceStart: previous.sourceStart, sourceEnd: range.sourceEnd }]
      : [...merged, range];
  }, []);
  return struckRanges
    .filter(({ sourceStart, sourceEnd }) => letterOrDigitPattern.test(sourceText.slice(sourceStart, sourceEnd)))
    .map(range => trimSourceRange(sourceText, range));
}

function getStrikethroughMarkers(sourceText: string, { sourceStart, sourceEnd }: SourceRange): SourceReplacement[] {
  const followsText = sourceStart > 0 && sourceText[sourceStart - 1] !== " ";
  const endsWithPunctuation = endsWithPunctuationPattern.test(sourceText.slice(sourceStart, sourceEnd));
  const precedesWord = letterOrDigitPattern.test(sourceText.charAt(sourceEnd));
  const startMarker = `${followsText ? " " : ""}${STRIKETHROUGH_START}`;
  const endMarker = `${endsWithPunctuation ? "" : ","}${STRIKETHROUGH_END}${precedesWord ? " " : ""}`;
  return [
    { sourceStart, sourceEnd: sourceStart, speech: startMarker },
    { sourceStart: sourceEnd, sourceEnd, speech: endMarker },
  ];
}

function replacementsOverlap(a: SourceReplacement, b: SourceReplacement): boolean {
  return a.sourceStart < b.sourceEnd && b.sourceStart < a.sourceEnd;
}

/**
 * Combines the replacements for a block into a sorted, non-overlapping list.
 * Structural replacements always win over pattern replacements that they
 * overlap: an equation's source range isn't text, and the markers around
 * crossed-out text are no use unless both of them are said.
 */
function resolveReplacements(structuralReplacements: SourceReplacement[], patternReplacements: SourceReplacement[]): SourceReplacement[] {
  const compatiblePatternReplacements = patternReplacements.filter(
    replacement => !structuralReplacements.some(structuralReplacement => replacementsOverlap(replacement, structuralReplacement))
  );
  const sorted = sortBy([...structuralReplacements, ...compatiblePatternReplacements], replacement => replacement.sourceStart);
  return sorted.reduce<SourceReplacement[]>((accepted, replacement) => {
    const previous = accepted.at(-1);
    return (previous && replacement.sourceStart < previous.sourceEnd) ? accepted : [...accepted, replacement];
  }, []);
}

/**
 * Speech for an empty source range was added rather than made from any of the
 * block's text, so like a block's prefix and suffix, it gets no span: nothing
 * on the page is highlighted as being read while it's said.
 */
function appendSpeech(speechText: SpeechText, speech: string, sourceStart: number, sourceEnd: number, atomic: boolean): SpeechText {
  if (speech.length === 0) {
    return speechText;
  }
  const speechStart = speechText.speech.length;
  const span: NarrationSpan = { speechStart, speechEnd: speechStart + speech.length, sourceStart, sourceEnd, atomic };
  return {
    speech: speechText.speech + speech,
    spans: sourceStart === sourceEnd ? speechText.spans : [...speechText.spans, span],
  };
}

function buildSpeechFromSource(sourceText: string, replacements: SourceReplacement[]): SpeechText {
  const beforeTail = replacements.reduce<{ speechText: SpeechText, sourceCursor: number }>((accumulated, replacement) => {
    const unchangedText = sourceText.slice(accumulated.sourceCursor, replacement.sourceStart);
    const withUnchangedText = appendSpeech(accumulated.speechText, unchangedText, accumulated.sourceCursor, replacement.sourceStart, false);
    return {
      speechText: appendSpeech(withUnchangedText, replacement.speech, replacement.sourceStart, replacement.sourceEnd, true),
      sourceCursor: replacement.sourceEnd,
    };
  }, { speechText: emptySpeechText, sourceCursor: 0 });

  const tail = sourceText.slice(beforeTail.sourceCursor);
  return appendSpeech(beforeTail.speechText, tail, beforeTail.sourceCursor, sourceText.length, false);
}

function decorateSpeech({ speech, spans }: SpeechText, prefix: string, suffix: string): SpeechText {
  return {
    speech: `${prefix}${speech}${suffix}`,
    spans: spans.map(span => ({
      ...span,
      speechStart: span.speechStart + prefix.length,
      speechEnd: span.speechEnd + prefix.length,
    })),
  };
}

function getGeneratedReading<T>(readings: Map<T, string>, item: T, itemDescription: string): string {
  const reading = readings.get(item);
  if (reading === undefined) {
    throw new Error(`No reading was generated for ${itemDescription}`);
  }
  return reading;
}

function verbalizeTextBlock(block: NarrationTextBlock, context: BlockContext, equationReadings: Map<NarrationMathPiece, string>): SpeechText {
  const mathReplacements = block.pieces.filter(isMathPiece).map(piece => ({
    sourceStart: piece.sourceStart,
    sourceEnd: piece.sourceEnd,
    speech: getGeneratedReading(equationReadings, piece, `equation: ${piece.tex}`),
  }));
  const strikethroughMarkers = findStruckRanges(block).flatMap(range => getStrikethroughMarkers(block.sourceText, range));
  const textReplacements = [...findPatternReplacements(block.sourceText), ...findFootnoteMarkerGaps(block)];
  const replacements = resolveReplacements([...strikethroughMarkers, ...mathReplacements], textReplacements);
  const body = buildSpeechFromSource(block.sourceText, replacements);
  if (body.speech.trim().length === 0) {
    return emptySpeechText;
  }

  const listPrefix = context.listNumber !== null ? `${context.listNumber}. ` : "";
  // The speech model only pauses between blocks when the first one ends with
  // punctuation. Without a full stop, consecutive headings or list items are
  // read as one run-on sentence.
  const needsStop = !endsWithPunctuationPattern.test(body.speech);
  return decorateSpeech(body, listPrefix, needsStop ? "." : "");
}

function getEquationContext(block: NarrationTextBlock, piece: NarrationMathPiece): string {
  return block.sourceText.slice(
    Math.max(0, piece.sourceStart - MATH_CONTEXT_CHARACTERS),
    piece.sourceEnd + MATH_CONTEXT_CHARACTERS,
  );
}

function getRowsByTable(domBlocks: NarrationDomBlock[]): NarrationTableRowBlock[][] {
  const rowBlocks = domBlocks.filter(isTableRowBlock);
  return uniq(rowBlocks.map(row => row.table)).map(table => rowBlocks.filter(row => row.table === table));
}

/** Tables with the same key are the same all the way through. How a row is read can depend on any of the others, especially the headers. */
function getTableKey(rows: NarrationTableRowBlock[]): string {
  return JSON.stringify(rows.map(({ isHeader, cells }) => [isHeader, cells]));
}

/** What a script says for a range of a block's source text that was given a reading. Something with an empty reading isn't in the script. */
function findReading(scriptBlocks: NarrationScriptBlock[], sourceStart: number, sourceEnd: number): string {
  const readings = scriptBlocks.flatMap(({ speech, spans }) => spans
    .filter(span => span.atomic && span.sourceStart === sourceStart && span.sourceEnd === sourceEnd)
    .map(span => speech.slice(span.speechStart, span.speechEnd))
  );
  return readings.at(0) ?? "";
}

function getPreviousReadings(previous: PreviousNarration|null): PreviousReadings {
  if (!previous) {
    return { equations: new Map(), tables: new Map() };
  }
  const domBlocks = extractNarrationBlocks(parseNarratedHtml(previous.html));
  const scriptBlocksByDocumentIndex = groupBy(previous.script.blocks, block => block.documentIndex);
  const getScriptBlocks = (block: NarrationDomBlock) => scriptBlocksByDocumentIndex[domBlocks.indexOf(block)] ?? [];
  return {
    equations: new Map(domBlocks.filter(isTextBlock).map((block): [string, string[]] => [
      block.fingerprint,
      block.pieces.filter(isMathPiece).map(piece => findReading(getScriptBlocks(block), piece.sourceStart, piece.sourceEnd)),
    ])),
    tables: new Map(getRowsByTable(domBlocks).map((rows): [string, string[]] => [
      getTableKey(rows),
      rows.map(row => findReading(getScriptBlocks(row), 0, 1)),
    ])),
  };
}

function getUnchangedMathReadings(domBlocks: NarrationDomBlock[], previousReadings: PreviousReadings): Map<NarrationMathPiece, string> {
  return new Map(domBlocks.filter(isTextBlock).flatMap(block => {
    const readings = previousReadings.equations.get(block.fingerprint);
    return readings ? block.pieces.filter(isMathPiece).map((piece, i): [NarrationMathPiece, string] => [piece, readings[i]]) : [];
  }));
}

async function getMathReadings(domBlocks: NarrationDomBlock[], previousReadings: PreviousReadings): Promise<Map<NarrationMathPiece, string>> {
  const unchangedReadings = getUnchangedMathReadings(domBlocks, previousReadings);
  const equations = domBlocks.filter(isTextBlock).flatMap(
    block => block.pieces.filter(isMathPiece).filter(piece => !unchangedReadings.has(piece)).map(piece => ({ block, piece }))
  );
  const readings = await verbalizeEquations(equations.map(({ block, piece }) => ({
    latex: piece.tex,
    display: piece.display,
    context: getEquationContext(block, piece),
  })));
  return new Map([
    ...unchangedReadings,
    ...equations.map(({ piece }, i): [NarrationMathPiece, string] => [piece, readings[i]]),
  ]);
}

function getPrecedingText(domBlocks: NarrationDomBlock[], block: NarrationDomBlock): string {
  const precedingBlock = domBlocks.slice(0, domBlocks.indexOf(block)).findLast(candidate => candidate.type === "text");
  return precedingBlock?.type === "text" ? precedingBlock.sourceText.slice(-SURROUNDING_TEXT_CHARACTERS) : "";
}

function getFollowingText(domBlocks: NarrationDomBlock[], block: NarrationDomBlock): string {
  const followingBlock = domBlocks.slice(domBlocks.indexOf(block) + 1).find(candidate => candidate.type === "text");
  return followingBlock?.type === "text" ? followingBlock.sourceText.slice(0, SURROUNDING_TEXT_CHARACTERS) : "";
}

async function getTableRowReadings(domBlocks: NarrationDomBlock[], previousReadings: PreviousReadings): Promise<Map<NarrationTableRowBlock, string>> {
  const rowsByTable = getRowsByTable(domBlocks);
  const newTables = rowsByTable.filter(rows => !previousReadings.tables.has(getTableKey(rows)));
  const newReadings = await verbalizeTables(newTables.map(rows => ({
    precedingText: getPrecedingText(domBlocks, rows[0]),
    rows: rows.map(({ isHeader, cells }) => ({ isHeader, cells })),
  })));
  const readingsByTableKey = new Map([
    ...previousReadings.tables,
    ...newTables.map((rows, i): [string, string[]] => [getTableKey(rows), newReadings[i]]),
  ]);
  return new Map(rowsByTable.flatMap(rows => {
    const readings = readingsByTableKey.get(getTableKey(rows)) ?? [];
    return rows.map((row, i): [NarrationTableRowBlock, string] => [row, readings[i]]);
  }));
}

async function getImageReadings(domBlocks: NarrationDomBlock[], postTitle: string): Promise<Map<NarrationImageBlock, string>> {
  const imageBlocks = domBlocks.filter(isImageBlock);
  const readings = await describeImages(imageBlocks.map(block => ({
    imageUrl: block.src,
    altText: block.alt,
    precedingText: getPrecedingText(domBlocks, block),
    followingText: getFollowingText(domBlocks, block),
  })), postTitle);
  return new Map(imageBlocks.map((block, i) => [block, readings[i]]));
}

/**
 * Speech for a block that isn't read word for word: a table row, the
 * description of an image, or an announcement that something was left out.
 */
function getWholeBlockSpeech(speech: string): SpeechText {
  if (speech.trim().length === 0) {
    return emptySpeechText;
  }
  const spokenText = endsWithPunctuationPattern.test(speech) ? speech : `${speech}.`;
  return {
    speech: spokenText,
    spans: [{ speechStart: 0, speechEnd: spokenText.length, sourceStart: 0, sourceEnd: 1, atomic: true }],
  };
}

function getBlockSpeech(block: NarrationDomBlock, context: BlockContext, readings: GeneratedReadings): SpeechText {
  switch (block.type) {
    case "text":
      return verbalizeTextBlock(block, context, readings.equations);
    case "tableRow":
      return getWholeBlockSpeech(getGeneratedReading(readings.tableRows, block, `table row: ${block.cells.join(" | ")}`));
    case "image":
      return getWholeBlockSpeech(getGeneratedReading(readings.images, block, `image: ${block.src}`));
    case "omitted":
      return getWholeBlockSpeech(omittedBlockAnnouncements[block.omittedKind]);
  }
}

function getReferencedFootnoteIds(block: NarrationDomBlock): string[] {
  switch (block.type) {
    case "text":
      return block.pieces.flatMap(piece => piece.type === "footnoteRef" ? [piece.footnoteId] : []);
    case "tableRow":
      return Array.from(block.element.querySelectorAll(footnoteReferenceSelector)).flatMap(reference => {
        const footnoteId = reference.getAttribute("data-footnote-id");
        return footnoteId ? [footnoteId] : [];
      });
    case "image":
    case "omitted":
      return [];
  }
}

/**
 * Announces where each quotation starts and ends. The blocks that say so are
 * the first and last ones in the quotation that have anything to say, which
 * needn't be text: quotations often end with an image.
 */
function addQuoteMarkers(drafts: DocumentBlockDraft[]): DocumentBlockDraft[] {
  const spokenQuotes = drafts.map(draft => draft.speechText.speech.length > 0 ? draft.context.quote : null);
  return drafts.map((draft, i) => {
    const quote = spokenQuotes[i];
    if (!quote) {
      return draft;
    }
    const prefix = spokenQuotes.indexOf(quote) === i ? "Quote: " : "";
    const suffix = spokenQuotes.lastIndexOf(quote) === i ? " End quote." : "";
    return { ...draft, speechText: decorateSpeech(draft.speechText, prefix, suffix) };
  });
}

function toPlaybackBlock(draft: DocumentBlockDraft, prefix: string, suffix: string): PlaybackBlock {
  const { speech, spans } = decorateSpeech(draft.speechText, prefix, suffix);
  return {
    block: { documentIndex: draft.documentIndex, fingerprint: draft.fingerprint, speech, spans },
    startsSection: draft.context.isHeading,
  };
}

function getFootnotePlaybackBlocks(footnoteDrafts: DocumentBlockDraft[]): PlaybackBlock[] {
  const spokenDrafts = footnoteDrafts.filter(draft => draft.speechText.speech.length > 0);
  return spokenDrafts.map((draft, i) => toPlaybackBlock(
    draft,
    i === 0 ? `Footnote ${draft.context.footnote?.number}: ` : "",
    i === spokenDrafts.length - 1 ? " End of footnote." : "",
  ));
}

/**
 * Puts the post's blocks into the order they're read in: document order,
 * except that each footnote is read right after the first block that
 * references it. Footnotes that nothing references are read at the end.
 */
function orderBlocksForPlayback(drafts: DocumentBlockDraft[]): PlaybackBlock[] {
  const footnoteDraftsById = groupBy(drafts.filter(draft => draft.context.footnote), draft => draft.context.footnote?.id);
  const readFootnoteIds = new Set<string>();
  const playbackBlocks: PlaybackBlock[] = [];

  for (const draft of drafts) {
    if (draft.context.footnote) {
      continue;
    }
    if (draft.speechText.speech.length > 0) {
      playbackBlocks.push(toPlaybackBlock(draft, "", ""));
    }
    for (const footnoteId of draft.referencedFootnoteIds) {
      if (readFootnoteIds.has(footnoteId) || !footnoteDraftsById[footnoteId]) {
        continue;
      }
      readFootnoteIds.add(footnoteId);
      playbackBlocks.push(...getFootnotePlaybackBlocks(footnoteDraftsById[footnoteId]));
    }
  }

  const unreferencedFootnoteIds = Object.keys(footnoteDraftsById).filter(footnoteId => !readFootnoteIds.has(footnoteId));
  const unreferencedFootnoteBlocks = sortBy(unreferencedFootnoteIds, footnoteId => footnoteDraftsById[footnoteId][0].documentIndex)
    .flatMap(footnoteId => getFootnotePlaybackBlocks(footnoteDraftsById[footnoteId]));

  return [...playbackBlocks, ...unreferencedFootnoteBlocks];
}

export function getPostIntroduction(title: string, authorNames: string[]): string {
  const titleSentence = endsWithPunctuationPattern.test(title) ? title : `${title}.`;
  const authors = new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(authorNames);
  return `${titleSentence} By ${authors}.`;
}

function getRetractedCommentIntroduction(
  comment: Pick<DbComment, "answer"|"parentCommentId">,
  authorName: string,
  parentAuthorName: string|null,
): string {
  if (comment.parentCommentId) {
    return parentAuthorName ? `Retracted reply by ${authorName} to ${parentAuthorName}.` : `Retracted reply by ${authorName}.`;
  }
  return comment.answer ? `Retracted answer by ${authorName}.` : `Retracted comment by ${authorName}.`;
}

/**
 * Comments are heard one after another, in the order they're shown, so a
 * reply says whose comment it's replying to. `parentAuthorName` is null for a
 * comment that isn't a reply, and for a reply to a comment whose author isn't
 * shown. A retracted comment's text is crossed out on the page without
 * anything in the text saying so, so its introduction says that it's retracted.
 */
export function getCommentIntroduction(
  comment: Pick<DbComment, "answer"|"parentCommentId"|"retracted">,
  authorName: string,
  parentAuthorName: string|null,
): string {
  if (comment.retracted) {
    return getRetractedCommentIntroduction(comment, authorName, parentAuthorName);
  }
  if (comment.parentCommentId) {
    return parentAuthorName ? `${authorName} replies to ${parentAuthorName}.` : `Reply by ${authorName}.`;
  }
  return comment.answer ? `Answer by ${authorName}.` : `Comment by ${authorName}.`;
}

function getIntroBlock(introduction: string): PlaybackBlock {
  return {
    block: { documentIndex: null, fingerprint: null, speech: introduction, spans: [] },
    startsSection: true,
  };
}

function getLastMatchEnd(text: string, pattern: RegExp): number|null {
  const lastMatch = Array.from(text.matchAll(pattern)).at(-1);
  return lastMatch ? lastMatch.index + lastMatch[0].length : null;
}

/**
 * Where to split a block that's too long to be one request: after the last
 * sentence that fits, or failing that, the last word. Never inside speech that
 * was generated for a single element, such as an equation.
 */
function findCutPoint(block: NarrationScriptBlock): number {
  const window = block.speech.slice(0, BLOCK_MAX_CHARACTERS);
  const cutPoint = getLastMatchEnd(window, sentenceBreakPattern) ?? getLastMatchEnd(window, wordBreakPattern) ?? window.length;
  const spanContainingCut = block.spans.find(span => span.atomic && span.speechStart < cutPoint && cutPoint < span.speechEnd);
  return spanContainingCut ? spanContainingCut.speechEnd : cutPoint;
}

function sliceSpan(span: NarrationSpan, sliceStart: number, sliceEnd: number): NarrationSpan {
  const speechStart = Math.max(span.speechStart, sliceStart);
  const speechEnd = Math.min(span.speechEnd, sliceEnd);
  return {
    speechStart: speechStart - sliceStart,
    speechEnd: speechEnd - sliceStart,
    sourceStart: span.atomic ? span.sourceStart : span.sourceStart + (speechStart - span.speechStart),
    sourceEnd: span.atomic ? span.sourceEnd : span.sourceStart + (speechEnd - span.speechStart),
    atomic: span.atomic,
  };
}

function sliceBlock(block: NarrationScriptBlock, sliceStart: number, sliceEnd: number): NarrationScriptBlock {
  return {
    ...block,
    speech: block.speech.slice(sliceStart, sliceEnd),
    spans: block.spans
      .filter(span => span.speechStart < sliceEnd && sliceStart < span.speechEnd)
      .map(span => sliceSpan(span, sliceStart, sliceEnd)),
  };
}

function splitOversizeBlock(playbackBlock: PlaybackBlock): PlaybackBlock[] {
  const { block } = playbackBlock;
  if (block.speech.length <= BLOCK_MAX_CHARACTERS) {
    return [playbackBlock];
  }
  const cutPoint = findCutPoint(block);
  if (cutPoint >= block.speech.length) {
    return [playbackBlock];
  }
  return [
    { block: sliceBlock(block, 0, cutPoint), startsSection: playbackBlock.startsSection },
    ...splitOversizeBlock({ block: sliceBlock(block, cutPoint, block.speech.length), startsSection: false }),
  ];
}

function getSegmentTargetCharacters(precedingSegments: NarrationSegmentPlan[]): number {
  const previousSegment = precedingSegments.at(-1);
  if (!previousSegment) {
    return FIRST_SEGMENT_TARGET_CHARACTERS;
  }
  const growthFactor = precedingSegments.length === 1 ? SECOND_SEGMENT_GROWTH_FACTOR : SEGMENT_GROWTH_FACTOR;
  return clamp(
    previousSegment.characterCount * growthFactor,
    FIRST_SEGMENT_TARGET_CHARACTERS,
    SEGMENT_TARGET_CHARACTERS,
  );
}

/**
 * Groups blocks into the segments that audio is generated for. Segments end
 * at block boundaries, and preferably just before a heading.
 */
function planSegments(playbackBlocks: PlaybackBlock[]): NarrationSegmentPlan[] {
  const segments: NarrationSegmentPlan[] = [];
  let startBlockIndex = 0;

  for (let blockIndex = 1; blockIndex <= playbackBlocks.length; blockIndex++) {
    const targetCharacters = getSegmentTargetCharacters(segments);
    const currentBlocks = playbackBlocks.slice(startBlockIndex, blockIndex).map(({ block }) => block);
    const currentCharacters = getNarrationSegmentText(currentBlocks).length;
    const nextBlock = playbackBlocks.at(blockIndex);

    const isLastBlock = !nextBlock;
    const nextBlockOverflows = !!nextBlock
      && currentCharacters + NARRATION_BLOCK_SEPARATOR.length + nextBlock.block.speech.length > targetCharacters;
    const nextBlockStartsSection = !!nextBlock && nextBlock.startsSection && currentCharacters >= targetCharacters / 2;

    if (isLastBlock || nextBlockOverflows || nextBlockStartsSection) {
      segments.push({ startBlockIndex, endBlockIndex: blockIndex, characterCount: currentCharacters });
      startBlockIndex = blockIndex;
    }
  }
  return segments;
}

/** Whether two runs of blocks say the same thing, made in the same way from the same text, so that audio for one is audio for the other */
export function haveSameSpeech(blocks: NarrationScriptBlock[], otherBlocks: NarrationScriptBlock[]): boolean {
  return blocks.length === otherBlocks.length && blocks.every(({ fingerprint, speech, spans }, i) => {
    const other = otherBlocks[i];
    return fingerprint === other.fingerprint && speech === other.speech && isEqual(spans, other.spans);
  });
}

/** Finds the segments of the previous script that are in this one too, wherever they've moved to */
function findUnchangedSegments(blocks: NarrationScriptBlock[], previous: PreviousNarration): NarrationSegmentPlan[] {
  const unchangedSegments = previous.segments.reduce<NarrationSegmentPlan[]>((found, previousSegment) => {
    const { startBlockIndex: previousStart, endBlockIndex: previousEnd, characterCount } = previousSegment;
    const previousBlocks = previous.script.blocks.slice(previousStart, previousEnd);
    const startBlockIndex = blocks.findIndex((_, start) => {
      const end = start + previousBlocks.length;
      const isTaken = found.some(segment => segment.startBlockIndex < end && start < segment.endBlockIndex);
      return !isTaken && haveSameSpeech(blocks.slice(start, end), previousBlocks);
    });
    return startBlockIndex >= 0
      ? [...found, { startBlockIndex, endBlockIndex: startBlockIndex + previousBlocks.length, characterCount }]
      : found;
  }, []);
  return sortBy(unchangedSegments, segment => segment.startBlockIndex);
}

function planSegmentsBetween(playbackBlocks: PlaybackBlock[], start: number, end: number): NarrationSegmentPlan[] {
  return planSegments(playbackBlocks.slice(start, end)).map(segment => ({
    ...segment,
    startBlockIndex: segment.startBlockIndex + start,
    endBlockIndex: segment.endBlockIndex + start,
  }));
}

/**
 * Plans the segments of a document that had a script before it was edited.
 * The segments that the edit didn't touch stay as they were, so that they can
 * be heard from the audio they already have, and only what's between them is
 * divided again. Dividing all of it again would move the boundaries of every
 * segment after the edit.
 */
function planSegmentsAfterEdit(playbackBlocks: PlaybackBlock[], previous: PreviousNarration): NarrationSegmentPlan[] {
  const unchangedSegments = findUnchangedSegments(playbackBlocks.map(({ block }) => block), previous);
  const beforeAndDuring = unchangedSegments.flatMap((segment, i) => {
    const previousEnd = unchangedSegments[i - 1]?.endBlockIndex ?? 0;
    return [...planSegmentsBetween(playbackBlocks, previousEnd, segment.startBlockIndex), segment];
  });
  const lastEnd = unchangedSegments.at(-1)?.endBlockIndex ?? 0;
  return [...beforeAndDuring, ...planSegmentsBetween(playbackBlocks, lastEnd, playbackBlocks.length)];
}

function parseNarratedHtml(html: string): Element {
  const { document } = getLinkedom()(`<!DOCTYPE html><html><body>${html}</body></html>`);
  return document.body;
}

export function getNarrationSegmentText(blocks: NarrationScriptBlock[]): string {
  return blocks.map(block => block.speech).join(NARRATION_BLOCK_SEPARATOR);
}

/**
 * Converts the HTML of a post or comment into the script that its narration
 * is generated from: what to say for each of its blocks, in what order, and
 * how that divides into segments. If the document had a script before it was
 * edited (`previous`), the parts that are unchanged are kept as they were.
 */
export async function buildNarrationScript(
  html: string,
  documentInfo: NarrationDocumentInfo,
  previous: PreviousNarration|null,
): Promise<BuiltNarrationScript> {
  const root = parseNarratedHtml(html);
  const previousReadings = getPreviousReadings(previous);
  const domBlocks = extractNarrationBlocks(root);
  const contexts = getBlockContexts(domBlocks, root);
  const [equations, tableRows, images] = await Promise.all([
    getMathReadings(domBlocks, previousReadings),
    getTableRowReadings(domBlocks, previousReadings),
    getImageReadings(domBlocks, documentInfo.postTitle),
  ]);
  const readings: GeneratedReadings = { equations, tableRows, images };

  const drafts = addQuoteMarkers(domBlocks.map((block, documentIndex): DocumentBlockDraft => ({
    documentIndex,
    fingerprint: block.fingerprint,
    speechText: getBlockSpeech(block, contexts[documentIndex], readings),
    context: contexts[documentIndex],
    referencedFootnoteIds: getReferencedFootnoteIds(block),
  })));

  const playbackBlocks = [getIntroBlock(documentInfo.introduction), ...orderBlocksForPlayback(drafts)].flatMap(splitOversizeBlock);
  return {
    script: { blocks: playbackBlocks.map(({ block }) => block) },
    segments: previous ? planSegmentsAfterEdit(playbackBlocks, previous) : planSegments(playbackBlocks),
  };
}
