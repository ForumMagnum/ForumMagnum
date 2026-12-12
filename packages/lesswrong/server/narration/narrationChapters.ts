import sortBy from "lodash/sortBy";
import { parseDocumentFromString } from "@/lib/domParser";
import { extractNarrationBlocks } from "@/lib/narration/narrationBlocks";
import type { NarrationScript, NarrationSegmentTimings } from "@/lib/narration/narrationTypes";
import { extractTableOfContents } from "@/lib/tableOfContents";
import NarrationSegments from "@/server/collections/narrationSegments/collection";
import { fetchNarrationFile, type FinishedNarrationScript, type FinishedNarrationSegmentAudio } from "./narrationGeneration";
import { getBlockElement } from "./narrationScript";

/** Where in a podcast episode a section of its post begins */
export interface EpisodeChapter {
  /** The section's heading, as the post's table of contents has it */
  title: string
  /** How far into the episode's audio the heading is read */
  startMs: number
}

interface SectionHeading {
  title: string
  /** Which block of the post the heading is, as an index into the post's blocks in document order (see extractNarrationBlocks) */
  documentIndex: number
}

interface HeadingBlock {
  title: string
  /** Which block of the script reads the heading, as an index into the script's blocks. -1 if none does. */
  blockIndex: number
}

interface SegmentInEpisode {
  segment: DbNarrationSegment
  audio: FinishedNarrationSegmentAudio
  /** How far into the episode the segment's audio begins */
  startMs: number
}

/** Which of the post's blocks an element is in: the nearest of the elements around it, itself included, that's a block. -1 if none is. */
function getEnclosingBlockIndex(element: Element|null, blockElements: Element[]): number {
  if (!element) {
    return -1;
  }
  const blockIndex = blockElements.indexOf(element);
  return blockIndex >= 0 ? blockIndex : getEnclosingBlockIndex(element.parentElement, blockElements);
}

/**
 * Which of the post's blocks a heading is. A heading that's a heading element
 * has its block inside it, or is it. One that's a paragraph in bold is inside
 * its block, which is the paragraph. -1 if it has no block, because there's
 * nothing in it to read.
 */
function getHeadingBlockIndex(heading: Element, blockElements: Element[]): number {
  const blockInsideHeading = blockElements.findIndex(blockElement => heading.contains(blockElement));
  return blockInsideHeading >= 0 ? blockInsideHeading : getEnclosingBlockIndex(heading.parentElement, blockElements);
}

/** The headings that a post's table of contents has, with the block of the post that each one is */
function getSectionHeadings(postHtml: string): SectionHeading[] {
  const { document, window } = parseDocumentFromString(postHtml);
  // The blocks have to be found first. Making the table of contents changes
  // the document: it gives each heading an ID, which is how they're found here.
  const blockElements = extractNarrationBlocks(document.body).map(getBlockElement);
  const sections = extractTableOfContents({ document, window })?.sections ?? [];
  return sections.flatMap(({ title, anchor }) => {
    const heading = title ? document.getElementById(anchor) : null;
    const documentIndex = heading ? getHeadingBlockIndex(heading, blockElements) : -1;
    return (title && documentIndex >= 0) ? [{ title: title.trim(), documentIndex }] : [];
  });
}

/**
 * When each of a script's segments begins in an episode that's made of the
 * given audio. An episode is its segments' audio joined end to end. (What's
 * recorded as each one's length isn't quite the length of its file, which
 * puts this a few hundredths of a second out for every segment before.)
 */
function getSegmentsInEpisode(segments: DbNarrationSegment[], segmentAudios: FinishedNarrationSegmentAudio[]): SegmentInEpisode[] {
  const audiosBySegmentId = new Map(segmentAudios.map(audio => [audio.narrationSegmentId, audio]));
  return segments.reduce<SegmentInEpisode[]>((segmentsSoFar, segment) => {
    const audio = audiosBySegmentId.get(segment._id);
    if (!audio) {
      throw new Error(`Narration segment ${segment._id} has no audio among an episode's`);
    }
    const previous = segmentsSoFar.at(-1);
    const startMs = previous ? previous.startMs + previous.audio.durationMs : 0;
    return [...segmentsSoFar, { segment, audio, startMs }];
  }, []);
}

async function fetchSegmentTimings(audio: FinishedNarrationSegmentAudio): Promise<NarrationSegmentTimings> {
  const response = await fetchNarrationFile(audio.timingsUrl);
  const timings: NarrationSegmentTimings = await response.json();
  return timings;
}

/** The headings whose blocks are in a segment, each with when it's read in the episode */
async function getSegmentChapters({ segment, audio, startMs }: SegmentInEpisode, headingBlocks: HeadingBlock[]): Promise<EpisodeChapter[]> {
  const headingsInSegment = headingBlocks.filter(({ blockIndex }) => segment.startBlockIndex <= blockIndex && blockIndex < segment.endBlockIndex);
  if (headingsInSegment.length === 0) {
    return [];
  }
  const timings = await fetchSegmentTimings(audio);
  return headingsInSegment.map(({ title, blockIndex }) => {
    const blockTiming = timings.blocks.find(block => block.blockIndex === blockIndex);
    if (!blockTiming) {
      throw new Error(`Block ${blockIndex} has no timing in the audio of the segment that it's in (${audio._id})`);
    }
    return { title, startMs: Math.round(startMs + blockTiming.startMs) };
  });
}

/**
 * Finds where each section of a post begins in an episode: for every heading
 * in the table of contents of the post (as the HTML that the script was made
 * from has it), when the script's reading of that heading comes in the
 * episode's audio, which is the given audio of the script's segments joined
 * in order. A heading that the script doesn't read has no chapter.
 */
export async function getEpisodeChapters(
  postHtml: string,
  narrationScript: FinishedNarrationScript,
  segmentAudios: FinishedNarrationSegmentAudio[],
): Promise<EpisodeChapter[]> {
  const sectionHeadings = getSectionHeadings(postHtml);
  if (sectionHeadings.length === 0) {
    return [];
  }
  const [scriptResponse, segments] = await Promise.all([
    fetchNarrationFile(narrationScript.scriptUrl),
    NarrationSegments.find({ narrationScriptId: narrationScript._id }, { sort: { segmentIndex: 1 } }).fetch(),
  ]);
  const script: NarrationScript = await scriptResponse.json();
  const headingBlocks = sectionHeadings.map(({ title, documentIndex }): HeadingBlock => ({
    title,
    blockIndex: script.blocks.findIndex(block => block.documentIndex === documentIndex),
  }));

  const segmentsInEpisode = getSegmentsInEpisode(segments, segmentAudios);
  const chaptersBySegment = await Promise.all(segmentsInEpisode.map(segmentInEpisode => getSegmentChapters(segmentInEpisode, headingBlocks)));
  return sortBy(chaptersBySegment.flat(), chapter => chapter.startMs);
}
