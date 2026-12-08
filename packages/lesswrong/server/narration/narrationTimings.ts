import {
  NARRATION_BLOCK_SEPARATOR,
  type NarrationBlockTiming,
  type NarrationScriptBlock,
  type NarrationSegmentTimings,
  type NarrationSpan,
  type NarrationWordTiming,
} from "@/lib/narration/narrationTypes";
import mean from "lodash/mean";
import type { AlignedWord, ElevenLabsAlignment, RecordingAlignment } from "./elevenLabs";

/**
 * The most that the words of a block of a post's own text can lose, on
 * average, against what's heard where a recording's alignment puts them, for
 * the block to count as being in the recording. In the recordings that this
 * was chosen from, 98% of the blocks of ten or more words scored under 2, and
 * the ones known not to have been said scored 5 or more.
 */
const MAX_SPOKEN_TEXT_LOSS = 4;
/**
 * A block whose words are ours rather than the post's is in a recording if
 * the reader spent at least this long where the alignment puts it. Something
 * that wasn't said at all is given the pause between its neighbours, which
 * is shorter.
 */
const MIN_REWORDED_BLOCK_MS = 3000;

interface CharacterTimes {
  startMs: number[]
  endMs: number[]
}

export interface SegmentTimingsResult {
  timings: NarrationSegmentTimings
  durationMs: number
}

/**
 * Converts an alignment (which has one entry per character of the text, where
 * a character may be more than one UTF-16 code unit) into times indexed by
 * string offset into the text.
 */
function getCharacterTimes(text: string, alignment: ElevenLabsAlignment): CharacterTimes {
  const alignedText = alignment.characters.join("");
  if (alignedText !== text) {
    const firstDifference = Array.from(text).findIndex((char, i) => char !== alignedText[i]);
    throw new Error(
      `Speech alignment doesn't match the text that was sent (${alignedText.length} vs ${text.length} characters, `
      + `first difference at ${firstDifference}: ${JSON.stringify(alignedText.slice(firstDifference, firstDifference + 40))} `
      + `vs ${JSON.stringify(text.slice(firstDifference, firstDifference + 40))})`
    );
  }
  return {
    startMs: alignment.characters.flatMap((character, i) =>
      new Array<number>(character.length).fill(Math.round(alignment.character_start_times_seconds[i] * 1000))
    ),
    endMs: alignment.characters.flatMap((character, i) =>
      new Array<number>(character.length).fill(Math.round(alignment.character_end_times_seconds[i] * 1000))
    ),
  };
}

function getSpanSourceRange(span: NarrationSpan, speechStart: number, speechEnd: number): [number, number] {
  if (span.atomic) {
    return [span.sourceStart, span.sourceEnd];
  }
  return [
    span.sourceStart + Math.max(speechStart, span.speechStart) - span.speechStart,
    span.sourceStart + Math.min(speechEnd, span.speechEnd) - span.speechStart,
  ];
}

/**
 * The part of the block's source text that a range of its speech was made
 * from, or null if it wasn't made from any (eg, it's an added "Footnote 1:").
 */
function getSpeechSourceRange(spans: NarrationSpan[], speechStart: number, speechEnd: number): [number, number]|null {
  const sourceRanges = spans
    .filter(span => span.speechStart < speechEnd && speechStart < span.speechEnd)
    .map(span => getSpanSourceRange(span, speechStart, speechEnd));
  if (sourceRanges.length === 0) {
    return null;
  }
  return [
    Math.min(...sourceRanges.map(([sourceStart]) => sourceStart)),
    Math.max(...sourceRanges.map(([, sourceEnd]) => sourceEnd)),
  ];
}

/**
 * Consecutive words with the same source range are the reading of a single
 * element (an equation, for example), so they're merged into one entry.
 */
function mergeWordsWithSameSource(words: NarrationWordTiming[]): NarrationWordTiming[] {
  return words.reduce<NarrationWordTiming[]>((merged, word) => {
    const previous = merged.at(-1);
    if (previous && previous[2] === word[2] && previous[3] === word[3]) {
      return [...merged.slice(0, -1), [previous[0], word[1], word[2], word[3]]];
    }
    return [...merged, word];
  }, []);
}

function getBlockTiming(block: NarrationScriptBlock, blockIndex: number, textOffset: number, characterTimes: CharacterTimes): NarrationBlockTiming {
  const words = Array.from(block.speech.matchAll(/\S+/g)).flatMap((match): NarrationWordTiming[] => {
    const wordStart = match.index;
    const wordEnd = wordStart + match[0].length;
    const sourceRange = getSpeechSourceRange(block.spans, wordStart, wordEnd);
    if (!sourceRange) {
      return [];
    }
    return [[
      characterTimes.startMs[textOffset + wordStart],
      characterTimes.endMs[textOffset + wordEnd - 1],
      sourceRange[0],
      sourceRange[1],
    ]];
  });
  return {
    blockIndex,
    startMs: characterTimes.startMs[textOffset],
    endMs: characterTimes.endMs[textOffset + block.speech.length - 1],
    words: mergeWordsWithSameSource(words),
  };
}

/** Where each block's speech starts in the text that the blocks make when they're joined (see getNarrationSegmentText) */
function getBlockTextOffsets(blocks: NarrationScriptBlock[]): number[] {
  return blocks.map((_, i) =>
    blocks.slice(0, i).reduce((offset, block) => offset + block.speech.length + NARRATION_BLOCK_SEPARATOR.length, 0)
  );
}

/**
 * Given the blocks of a segment and the alignment of the speech generated for
 * the segment's text, works out when each block is spoken, and when each word
 * of the post's own text is.
 */
export function buildSegmentTimings(
  blocks: NarrationScriptBlock[],
  startBlockIndex: number,
  segmentText: string,
  alignment: ElevenLabsAlignment,
): SegmentTimingsResult {
  const characterTimes = getCharacterTimes(segmentText, alignment);
  const textOffsets = getBlockTextOffsets(blocks);
  return {
    timings: {
      blocks: blocks.map((block, i) => getBlockTiming(block, startBlockIndex + i, textOffsets[i], characterTimes)),
    },
    durationMs: characterTimes.endMs.at(-1) ?? 0,
  };
}

/**
 * The average loss of each block's words, given the words of the text that
 * the blocks make when they're joined. Null for a block that has no words.
 */
function getBlockLosses(blocks: NarrationScriptBlock[], scriptText: string, words: AlignedWord[]): Array<number|null> {
  if (words.map(word => word.text).join("") !== scriptText) {
    throw new Error("The words of the recording's alignment don't make up the text that was sent");
  }
  let textOffset = 0;
  const wordStarts = words.map(word => {
    const wordStart = textOffset;
    textOffset += word.text.length;
    return wordStart;
  });
  return getBlockTextOffsets(blocks).map((blockStart, i) => {
    const blockEnd = blockStart + blocks[i].speech.length;
    const losses = words
      .filter((word, wordIndex) => blockStart <= wordStarts[wordIndex] && wordStarts[wordIndex] < blockEnd && word.text.trim().length > 0)
      .map(word => word.loss);
    return losses.length > 0 ? mean(losses) : null;
  });
}

/**
 * Whether a block's speech is all ours, rather than any of it being the
 * post's own text: a description of an image, a row of a table read out, an
 * equation read out on a line of its own, or a notice that something was
 * left out. Someone reading the post aloud puts these in their own words.
 */
function isRewordedBlock(block: NarrationScriptBlock): boolean {
  return block.spans.length > 0 && block.spans.every(span => span.atomic);
}

function isBlockInRecording(block: NarrationScriptBlock, blockTiming: NarrationBlockTiming, loss: number|null): boolean {
  if (isRewordedBlock(block)) {
    return blockTiming.endMs - blockTiming.startMs >= MIN_REWORDED_BLOCK_MS;
  }
  return loss === null || loss <= MAX_SPOKEN_TEXT_LOSS;
}

/**
 * How many of the pieces that a text was returned in (its characters, or its
 * words) make up the first `length` characters of it. Throws if no number of
 * them does.
 */
function countPiecesInPrefix(pieces: string[], length: number): number {
  let prefixLength = 0;
  let pieceCount = 0;
  while (prefixLength < length && pieceCount < pieces.length) {
    prefixLength += pieces[pieceCount].length;
    pieceCount++;
  }
  if (prefixLength !== length) {
    throw new Error(`The recording's alignment doesn't divide where a block of the script ends (at ${length})`);
  }
  return pieceCount;
}

/**
 * The part of a recording's alignment that's of `text`, which is the
 * beginning of the text that was aligned, up to the end of one of its blocks
 */
function sliceRecordingAlignment({ alignment, words }: RecordingAlignment, text: string): RecordingAlignment {
  const characterCount = countPiecesInPrefix(alignment.characters, text.length);
  const wordCount = countPiecesInPrefix(words.map(word => word.text), text.length);
  return {
    alignment: {
      characters: alignment.characters.slice(0, characterCount),
      character_start_times_seconds: alignment.character_start_times_seconds.slice(0, characterCount),
      character_end_times_seconds: alignment.character_end_times_seconds.slice(0, characterCount),
    },
    words: words.slice(0, wordCount),
  };
}

/**
 * Given a script and the alignment of its text with a recording of a person
 * reading what the script is of, works out when each block is said in the
 * recording.
 *
 * A recording doesn't have everything that a script does: the reader may
 * skip a footnote, or the post may have gained a preface since. The
 * alignment gives a time to all of it anyway (see alignRecordingWithText),
 * so the blocks that the recording doesn't have are left out of the timings.
 * For the post's own text, those are the blocks whose words don't match
 * what's heard there. Where the script's words are ours, the reader's will
 * differ, so such a block is kept if the reader took some time over it, as
 * they do when describing an image.
 *
 * The alignment can also be of only the beginning of the text. The blocks
 * from the one where it stops are left out as well.
 */
export function buildRecordingTimings(
  blocks: NarrationScriptBlock[],
  scriptText: string,
  recordingAlignment: RecordingAlignment,
): NarrationSegmentTimings {
  const alignedLength = recordingAlignment.alignment.characters.join("").length;
  const blockEnds = getBlockTextOffsets(blocks).map((blockStart, i) => blockStart + blocks[i].speech.length);
  const alignedBlockCount = blockEnds.filter(blockEnd => blockEnd <= alignedLength).length;
  if (alignedBlockCount === 0) {
    throw new Error("The recording's alignment stops before the end of the script's first block");
  }
  const alignedBlocks = blocks.slice(0, alignedBlockCount);
  const alignedText = scriptText.slice(0, blockEnds[alignedBlockCount - 1]);
  const { alignment, words } = sliceRecordingAlignment(recordingAlignment, alignedText);

  const { timings } = buildSegmentTimings(alignedBlocks, 0, alignedText, alignment);
  const blockLosses = getBlockLosses(alignedBlocks, alignedText, words);
  return {
    blocks: timings.blocks.filter(blockTiming =>
      isBlockInRecording(alignedBlocks[blockTiming.blockIndex], blockTiming, blockLosses[blockTiming.blockIndex])
    ),
  };
}
