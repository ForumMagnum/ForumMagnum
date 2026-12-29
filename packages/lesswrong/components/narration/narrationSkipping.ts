import clamp from "lodash/clamp";
import minBy from "lodash/minBy";
import sum from "lodash/sum";
import sumBy from "lodash/sumBy";
import type {
  NarrationBlockTiming,
  NarrationScript,
  NarrationScriptBlock,
  NarrationSegmentTimings,
  NarrationSkippableBlock,
} from "@/lib/narration/narrationTypes";
import type { NarrationPause } from "./narrationPauses";

/**
 * How far a pause can be from where the timings put it. In the generated
 * speech that this was chosen from, no pause between blocks was more than
 * 300ms out.
 */
const MAX_TIMING_ERROR_MS = 500;

/** What a listener has chosen not to hear */
export interface NarrationSkipSettings {
  skipsImages: boolean
  skipsFootnotes: boolean
}

/**
 * What's still said of a block that's skipped. An image at one end of a
 * quotation or a footnote is what says that it starts or ends there ("Quote:",
 * "End quote."), which listeners who don't hear the image still have to be told.
 */
interface SkippedBlock {
  keepsStartMarker: boolean
  keepsEndMarker: boolean
  /** How many characters of the block's speech are skipped */
  skippedCharacters: number
}

/** The blocks of a script that are skipped, by their indexes in it */
export type NarrationSkippedBlocks = ReadonlyMap<number, SkippedBlock>;

/** A part of a segment's audio that's passed over */
export interface NarrationSkip {
  startMs: number
  /** For a skip that lasts until the end of the segment, this is the segment's length */
  endMs: number
}

/** What's heard of a segment's audio */
export interface HeardSegmentAudio {
  skips: NarrationSkip[]
  /** The timings of the blocks that aren't skipped */
  timings: NarrationSegmentTimings
}

interface SpokenPart {
  startMs: number
  endMs: number
  isSkipped: boolean
}

function getSkippedBlock(
  { speech, spans }: NarrationScriptBlock,
  { isImage, isInFootnote }: NarrationSkippableBlock,
  { skipsImages, skipsFootnotes }: NarrationSkipSettings,
  isRecording: boolean,
): SkippedBlock|null {
  const wholeBlock: SkippedBlock = { keepsStartMarker: false, keepsEndMarker: false, skippedCharacters: speech.length };
  if (skipsFootnotes && isInFootnote) {
    return wholeBlock;
  }
  if (!skipsImages || !isImage) {
    return null;
  }
  const [description] = spans;
  const hasStartMarker = description.speechStart > 0;
  const hasEndMarker = description.speechEnd < speech.length;
  // With both, there's nothing between them but the image. In a recording,
  // the reader put the description in their own words, and the markers aren't
  // anywhere in particular.
  if (isRecording || hasStartMarker === hasEndMarker) {
    return wholeBlock;
  }
  return {
    keepsStartMarker: hasStartMarker,
    keepsEndMarker: hasEndMarker,
    skippedCharacters: description.speechEnd - description.speechStart,
  };
}

/** `isRecording` is whether the script is heard in a recording of a person reading it, rather than in generated speech */
export function findSkippedBlocks(
  script: NarrationScript,
  skippableBlocks: NarrationSkippableBlock[],
  skipSettings: NarrationSkipSettings,
  isRecording: boolean,
): NarrationSkippedBlocks {
  const skippableByDocumentIndex = new Map(skippableBlocks.map(block => [block.documentIndex, block]));
  return new Map(script.blocks.flatMap((block, blockIndex): Array<[number, SkippedBlock]> => {
    const skippable = block.documentIndex !== null ? skippableByDocumentIndex.get(block.documentIndex) : undefined;
    const skippedBlock = skippable ? getSkippedBlock(block, skippable, skipSettings, isRecording) : null;
    return skippedBlock ? [[blockIndex, skippedBlock]] : [];
  }));
}

/** How much of the speech in part of a script is heard: 1 if none of it is skipped, and 0 if all of it is */
export function getHeardFraction(
  script: NarrationScript,
  { startBlockIndex, endBlockIndex }: { startBlockIndex: number, endBlockIndex: number },
  skippedBlocks: NarrationSkippedBlocks,
): number {
  const blocks = script.blocks.slice(startBlockIndex, endBlockIndex);
  const characters = sumBy(blocks, block => block.speech.length);
  const skippedCharacters = sum(blocks.map((_, i) => skippedBlocks.get(startBlockIndex + i)?.skippedCharacters ?? 0));
  return 1 - (skippedCharacters / characters);
}

function getSpokenParts({ startMs, endMs, words }: NarrationBlockTiming, skippedBlock: SkippedBlock|undefined): SpokenPart[] {
  if (!skippedBlock) {
    return [{ startMs, endMs, isSkipped: false }];
  }
  const { keepsStartMarker, keepsEndMarker } = skippedBlock;
  const skipStartMs = keepsStartMarker ? words[0][0] : startMs;
  const skipEndMs = keepsEndMarker ? words[0][1] : endMs;
  return [
    ...(keepsStartMarker ? [{ startMs, endMs: skipStartMs, isSkipped: false }] : []),
    { startMs: skipStartMs, endMs: skipEndMs, isSkipped: true },
    ...(keepsEndMarker ? [{ startMs: skipEndMs, endMs, isSkipped: false }] : []),
  ];
}

/**
 * Where between two things that are said to jump from or to: the middle of
 * the pause between them.
 *
 * Generated speech comes with timings that are only roughly right. More often
 * than not, the time halfway between when one block is supposed to end and the
 * next to start isn't in the pause between them. So the pause is looked for
 * near there. There can be two that are near: a block can start with something
 * short that has a pause after it as well ("Quote:", or the number of a list
 * item). The timings count a pause as part of what's said before it, so the
 * right one is the one that ends closest to where they put the gap.
 */
function findJumpPoint(gapStartMs: number, gapEndMs: number, pauses: NarrationPause[]): number {
  const nearbyPauses = pauses.filter(pause =>
    pause.startMs <= gapEndMs + MAX_TIMING_ERROR_MS && gapStartMs - MAX_TIMING_ERROR_MS <= pause.endMs
  );
  const pauseBetween = minBy(nearbyPauses, pause => Math.abs(pause.endMs - clamp(pause.endMs, gapStartMs, gapEndMs)));
  const { startMs, endMs } = pauseBetween ?? { startMs: gapStartMs, endMs: gapEndMs };
  return (startMs + endMs) / 2;
}

/**
 * Works out what's heard of a segment's audio. `pauses` are where the audio
 * is silent; without them, skips start and end where the timings say to.
 */
export function getHeardSegmentAudio(
  timings: NarrationSegmentTimings,
  durationMs: number,
  skippedBlocks: NarrationSkippedBlocks,
  pauses: NarrationPause[],
): HeardSegmentAudio {
  const parts = timings.blocks.flatMap(blockTiming => getSpokenParts(blockTiming, skippedBlocks.get(blockTiming.blockIndex)));
  const skips = parts.flatMap((part, i): NarrationSkip[] => {
    const continuesSkip = i > 0 && parts[i - 1].isSkipped;
    if (!part.isSkipped || continuesSkip) {
      return [];
    }
    const nextHeardIndex = parts.findIndex((laterPart, j) => j > i && !laterPart.isSkipped);
    return [{
      startMs: i > 0 ? findJumpPoint(parts[i - 1].endMs, part.startMs, pauses) : 0,
      endMs: nextHeardIndex > 0 ? findJumpPoint(parts[nextHeardIndex - 1].endMs, parts[nextHeardIndex].startMs, pauses) : durationMs,
    }];
  });
  return {
    skips: skips.filter(skip => skip.startMs < skip.endMs),
    timings: { blocks: timings.blocks.filter(({ blockIndex }) => !skippedBlocks.has(blockIndex)) },
  };
}

/** How much of the audio before a time in it is heard */
export function getHeardMs(skips: NarrationSkip[], timeMs: number): number {
  return timeMs - sumBy(skips, skip => clamp(timeMs, skip.startMs, skip.endMs) - skip.startMs);
}

/** The time in the audio by which this much of it has been heard. It's never in a skip: where one starts, this is where it ends. */
export function getTimeAfterHearing(skips: NarrationSkip[], heardMs: number): number {
  return skips.reduce((timeMs, skip) => timeMs >= skip.startMs ? timeMs + skip.endMs - skip.startMs : timeMs, heardMs);
}
