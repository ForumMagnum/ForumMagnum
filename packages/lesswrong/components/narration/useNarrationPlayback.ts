import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useApolloClient, useMutation } from "@apollo/client/react";
import sum from "lodash/sum";
import { gql } from "@/lib/generated/gql-codegen";
import { isCommentNarratable } from "@/lib/narration/narratableComments";
import { matchNarrationBlockFingerprints } from "@/lib/narration/narrationBlocks";
import { captureException } from "@/lib/sentryWrapper";
import type {
  NarrationListenerSettings,
  NarrationScript,
  NarrationSegmentTimings,
  NarrationSkippableBlock,
  NarrationVoiceChoice,
} from "@/lib/narration/narrationTypes";
import {
  findCommentBodyElement,
  findNarrationComment,
  findNarrationCommentForElement,
  getNextNarrationComment,
  setNarrationFocusedComment,
  type NarrationCommentEntry,
  type NarrationCommentPlace,
} from "./narrationComments";
import {
  createNarrationHighlighter,
  disposeNarrationHighlighter,
  findBlockTimingAt,
  findScriptBlockIndexForNode,
  scrollToNarrationPosition,
  updateNarrationHighlight,
  type NarrationHighlighter,
} from "./narrationHighlighting";
import { findPauses, type NarrationPause } from "./narrationPauses";
import { getDraftEditorContainerId } from "./narrationPosition";
import { playSilence } from "./narrationSilence";
import {
  findSkippedBlocks,
  getHeardFraction,
  getHeardMs,
  getHeardSegmentAudio,
  getTimeAfterHearing,
  type HeardSegmentAudio,
  type NarrationSkippedBlocks,
  type NarrationSkipSettings,
} from "./narrationSkipping";

const PrepareNarrationMutation = gql(`
  mutation PrepareNarrationMutation($postId: String!) {
    prepareNarration(postId: $postId) {
      ...NarrationScriptFragment
    }
  }
`);

const PrepareCommentNarrationMutation = gql(`
  mutation PrepareCommentNarrationMutation($commentId: String!) {
    prepareCommentNarration(commentId: $commentId) {
      ...NarrationScriptFragment
    }
  }
`);

const GenerateNarrationSegmentAudioMutation = gql(`
  mutation GenerateNarrationSegmentAudioMutation($narrationSegmentId: String!, $voice: NarrationVoiceChoiceInput!) {
    generateNarrationSegmentAudio(narrationSegmentId: $narrationSegmentId, voice: $voice) {
      ...NarrationSegmentAudioFragment
    }
  }
`);

const AlignNarrationRecordingMutation = gql(`
  mutation AlignNarrationRecordingMutation($narrationScriptId: String!) {
    alignNarrationRecording(narrationScriptId: $narrationScriptId) {
      ...NarrationRecordingAlignmentFragment
    }
  }
`);

const NarrationSegmentAudiosQuery = gql(`
  query NarrationSegmentAudiosQuery($narrationScriptId: String!, $voice: NarrationVoiceChoiceInput!) {
    narrationSegmentAudios(narrationScriptId: $narrationScriptId, voice: $voice) {
      ...NarrationSegmentAudioFragment
    }
  }
`);

/** Used to place segments on the timeline before any audio has been generated to measure */
const DEFAULT_MS_PER_CHARACTER = 65;
/**
 * How much of what follows the segment being played is requested ahead of
 * time, in characters: a little more than is played, at the fastest speed, in
 * the time that a full-size segment takes to generate. It's counted in
 * characters rather than segments because a short segment doesn't take long
 * enough to play for the one after it to be generated meanwhile.
 */
const LOOKAHEAD_CHARACTERS = 1500;
/**
 * Playback that's this close to the end of a skip has finished it. After a
 * jump, the audio element can be slightly short of where it was told to go.
 */
const SKIP_END_TOLERANCE_MS = 50;
/** After the reader scrolls or types, how long before the page is scrolled to follow the narration again */
const USER_SCROLL_GRACE_MS = 5000;
const POST_CONTENT_ELEMENT_ID = "postContent";
/** Lexical puts this attribute on the element whose contents are the document */
const LEXICAL_ROOT_SELECTOR = "[data-lexical-editor]";
const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

export type NarrationPhase = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

/** Whether something is being played, or is on its way to being played: between two segments, the audio for the next one is loading */
export function isNarrationInProgress(phase: NarrationPhase): boolean {
  return phase === "loading" || phase === "playing";
}

/**
 * A part of a script that has audio of its own: one of the segments that
 * speech is generated for, or all of it, for a post that's heard from a
 * recording.
 */
type NarrationSegmentInfo = Pick<
  NarrationScriptFragment["segments"][number],
  "_id"|"startBlockIndex"|"endBlockIndex"|"characterCount"
>;

interface PreparedNarration {
  narrationScriptId: string
  segments: NarrationSegmentInfo[]
  script: NarrationScript
  skippableBlocks: NarrationSkippableBlock[]
  /** Whether it's heard from a recording, rather than in generated speech */
  isRecording: boolean
}

/** One of the segments of an item whose script has been loaded */
interface PreparedSegment {
  item: NarrationItem
  preparedNarration: PreparedNarration
  segmentIndex: number
}

interface LoadedSegmentAudio {
  /** What it's heard in; see getVoiceKey */
  voiceKey: string
  audioUrl: string
  durationMs: number
  timings: NarrationSegmentTimings
}

interface SegmentDuration {
  durationMs: number
  isEstimated: boolean
}

interface FinishedSegmentAudio {
  audioUrl: string
  timingsUrl: string
  durationMs: number
}

interface NarrationPostItem {
  type: "post"
  postId: string
  /**
   * If the post is a draft that's open in the editor, rather than on its own
   * page, which version of it is being read. Each version is a separate item.
   */
  draftVersion: number|null
}

/**
 * Something that's narrated as a unit, with a script and a timeline of its
 * own: the post, or one of its comments, in one of the places that the page
 * displays it. A comment that's displayed in both places is a separate item
 * in each, read from the same script. See getNextItem for the order that
 * playback goes through them in.
 */
export type NarrationItem =
  | NarrationPostItem
  | { type: "comment", commentId: string, place: NarrationCommentPlace };

/** The post that the page is for. It isn't narrated if it has no text of its own; see useNarrationPlayback. */
interface NarratedPost {
  postItem: NarrationItem
  postHasBody: boolean
}

/**
 * Where in an item to start playing from: partway through a segment, at the
 * start of a block of the script, or at the block that a node of the page is
 * in (the start of the item, if it isn't in one).
 */
type PlaybackPosition =
  | { type: "fraction", segmentIndex: number, fraction: number }
  | { type: "block", blockIndex: number }
  | { type: "node", node: Node };

interface PlaybackTarget {
  item: NarrationItem
  position: PlaybackPosition
}

/**
 * What things are heard in: the voices that the listener has chosen for
 * generated speech (null until the settings to use are known), and the
 * recording that the post is heard from in place of generated speech, if
 * there is one and the listener hasn't chosen otherwise. Also, what the
 * listener has chosen not to hear.
 */
interface NarrationSound {
  settings: NarrationListenerSettings|null
  postRecording: NarrationRecordingFragment|null
  skipSettings: NarrationSkipSettings
}

interface EngineState {
  /** Keyed by item, and by the recording that it's heard from, if it is; see getPreparedKey */
  prepared: Map<string, Promise<PreparedNarration>>
  /** Keyed by voice and segment; see getSegmentAudioKey */
  segmentAudios: Map<string, Promise<LoadedSegmentAudio>>
  /** The pauses in the audio files that have been searched for them. Keyed by URL. */
  pauses: Map<string, Promise<NarrationPause[]>>
  /** What the audio element currently holds */
  loadedSegment: PreparedSegment & {
    audio: LoadedSegmentAudio
    heardAudio: HeardSegmentAudio
  }|null
  /** Goes off when playback gets to the next thing that's skipped; see followSkips */
  skipTimer: number|undefined
  /** Incremented whenever playback is redirected, so that work started for an earlier request can tell it's been superseded */
  commandToken: number
  /** Incremented whenever what follows a segment starts being requested, so that requesting what followed an earlier one stops */
  lookaheadToken: number
  /** Where playback was last asked to start from, until the audio for it has been loaded */
  pendingTarget: PlaybackTarget|null
  /** Highlights what's being read in the item that the player is showing */
  highlighter: NarrationHighlighter|null
  highlighterItemKey: string|null
  /** Stops the silence that plays for as long as the narration is in progress; see playSilence. Null when there's none playing. */
  stopSilence: (() => void)|null
  lastUserScrollAt: number
  /**
   * Comments that would be skipped for having no karma, but that the listener
   * asked for by starting playback in one of them, or in a reply under them
   */
  unlockedCommentIds: Set<string>
}

export interface NarrationPlayback {
  audioRef: RefObject<HTMLAudioElement|null>
  audioEventHandlers: {
    onPlaying: () => void
    onPause: () => void
    onEnded: () => void
    onTimeUpdate: () => void
    onRateChange: () => void
    onSeeked: () => void
    onError: () => void
  }
  phase: NarrationPhase
  statusMessage: string|null
  errorMessage: string|null
  /** What's being narrated. The position and duration are within this, and don't count anything that's skipped. */
  currentItem: NarrationItem
  positionMs: number
  /** Null until the item's script has been loaded */
  durationMs: number|null
  durationIsEstimated: boolean
  play: () => void
  pause: () => void
  seekTo: (timelineMs: number) => void
  skip: (deltaMs: number) => void
}

/** Changes when what anything is heard in does, but not when what's skipped does. Null until the settings are known. */
function getSoundKey({ settings, postRecording }: NarrationSound): string|null {
  if (!settings) {
    return null;
  }
  return JSON.stringify([settings.postVoiceId, settings.commentVoiceId, settings.modelId, postRecording?._id ?? null]);
}

function getItemKey(item: NarrationItem): string {
  return item.type === "post" ? `post:${item.postId}:${item.draftVersion}` : `comment:${item.place}:${item.commentId}`;
}

/** What the listener's settings say to read an item in */
function getVoiceChoice(item: NarrationItem, settings: NarrationListenerSettings): NarrationVoiceChoice {
  return {
    voiceId: item.type === "post" ? settings.postVoiceId : settings.commentVoiceId,
    modelId: settings.modelId,
  };
}

function getRecordingVoiceKey(recording: NarrationRecordingFragment): string {
  return JSON.stringify(["recording", recording._id]);
}

/** The recording that an item is heard from, if it isn't heard in generated speech. Only the post can have one. */
function getItemRecording(item: NarrationItem, { postRecording }: NarrationSound): NarrationRecordingFragment|null {
  return item.type === "post" ? postRecording : null;
}

/**
 * Identifies what an item is heard in, among what the listener can choose: a
 * recording, or a voice and the model that speaks in it. Null if it's a voice
 * and the settings aren't known yet.
 */
function getVoiceKey(item: NarrationItem, sound: NarrationSound): string|null {
  const recording = getItemRecording(item, sound);
  if (recording) {
    return getRecordingVoiceKey(recording);
  }
  if (!sound.settings) {
    return null;
  }
  const { voiceId, modelId } = getVoiceChoice(item, sound.settings);
  return JSON.stringify([voiceId, modelId]);
}

/**
 * An item is prepared separately for a recording, because its script divides
 * differently: into segments for generated speech, and not at all for a
 * recording, which is a single file.
 */
function getPreparedKey(item: NarrationItem, recording: NarrationRecordingFragment|null): string {
  return recording ? `${getItemKey(item)}:recording:${recording._id}` : getItemKey(item);
}

/** A recording is of the whole of a post's script, so it's played as if the script had one segment */
function getWholeScriptSegment(narrationScript: NarrationScriptFragment, script: NarrationScript): NarrationSegmentInfo {
  return {
    _id: narrationScript._id,
    startBlockIndex: 0,
    endBlockIndex: script.blocks.length,
    characterCount: sum(narrationScript.segments.map(segment => segment.characterCount)),
  };
}

function getSegmentAudioKey(voiceKey: string, segmentId: string): string {
  return `${voiceKey}:${segmentId}`;
}

/** What's heard of a segment's audio depends on what's being skipped, as well as on the audio */
function getHeardAudioKey(audioKey: string, { skipsImages, skipsFootnotes }: NarrationSkipSettings): string {
  return JSON.stringify([audioKey, skipsImages, skipsFootnotes]);
}

function getSkippedBlocks({ script, skippableBlocks, isRecording }: PreparedNarration, skipSettings: NarrationSkipSettings): NarrationSkippedBlocks {
  return findSkippedBlocks(script, skippableBlocks, skipSettings, isRecording);
}

/** See getHeardFraction */
function getSegmentHeardFraction({ preparedNarration, segmentIndex }: PreparedSegment, skipSettings: NarrationSkipSettings): number {
  const { script, segments } = preparedNarration;
  return getHeardFraction(script, segments[segmentIndex], getSkippedBlocks(preparedNarration, skipSettings));
}

/**
 * A segment's audio has no file, timings or duration while it's being
 * generated. The server only sends audio that's finished (it waits for audio
 * that's on its way), so this is for the sake of the types.
 */
function getFinishedSegmentAudio(audio: NarrationSegmentAudioFragment): FinishedSegmentAudio {
  const { audioUrl, timingsUrl, durationMs } = audio;
  if (audioUrl === null || timingsUrl === null || durationMs === null) {
    throw new Error(`Narration audio ${audio._id} was sent before it was finished`);
  }
  return { audioUrl, timingsUrl, durationMs };
}

/**
 * The element that holds the text of a post that's open in the editor.
 * Highlighting there is safe while the post is being edited, because it
 * doesn't add or change any nodes (see narrationHighlighting), so the editor
 * doesn't see it. Null for editors other than Lexical; the post is then read
 * without being highlighted.
 */
function getDraftEditorRoot(postId: string): Element|null {
  return document.getElementById(getDraftEditorContainerId(postId))?.querySelector(LEXICAL_ROOT_SELECTOR) ?? null;
}

function getItemRoot(item: NarrationItem): Element|null {
  if (item.type === "comment") {
    return findCommentBodyElement(item.place, item.commentId);
  }
  return item.draftVersion !== null ? getDraftEditorRoot(item.postId) : document.getElementById(POST_CONTENT_ELEMENT_ID);
}

function isInEditableText(target: EventTarget|null): boolean {
  return target instanceof HTMLElement && target.isContentEditable;
}

const startOfItem: PlaybackPosition = { type: "fraction", segmentIndex: 0, fraction: 0 };

/**
 * The segment that a position is in, and the block to start at, if it's a
 * particular block.
 *
 * A position that's partway through a segment was worked out for the segments
 * that its item had at the time. The item can be divided differently by the
 * time it's played, if the listener changed between the post's recording and
 * generated speech while its audio was still loading. If it no longer has
 * that segment, the position is taken to be the start of the item.
 */
function locateInScript(prepared: PreparedNarration, { item, position }: PlaybackTarget): { segmentIndex: number, blockIndex: number|null, fraction: number } {
  if (position.type === "fraction") {
    const itemHasSegment = position.segmentIndex < prepared.segments.length;
    return itemHasSegment
      ? { segmentIndex: position.segmentIndex, blockIndex: null, fraction: position.fraction }
      : { segmentIndex: 0, blockIndex: null, fraction: 0 };
  }
  const blockIndex = position.type === "block"
    ? position.blockIndex
    : findBlockIndexForNode(prepared.script, item, position.node);
  if (blockIndex === null) {
    return { segmentIndex: 0, blockIndex: null, fraction: 0 };
  }
  const segmentIndex = prepared.segments.findIndex(segment => segment.startBlockIndex <= blockIndex && blockIndex < segment.endBlockIndex);
  return { segmentIndex, blockIndex, fraction: 0 };
}

/**
 * Where to go on from in a new version of a script, given the block that was
 * being read in the old one: the same block, or if that was changed or
 * removed, what now comes after the last block before it that wasn't.
 */
function findBlockIndexInNewVersion(oldScript: NarrationScript, newScript: NarrationScript, oldBlockIndex: number): number {
  const getFingerprints = ({ blocks }: NarrationScript) => blocks.map(block => block.fingerprint ?? "");
  const newBlockIndexes = matchNarrationBlockFingerprints(getFingerprints(oldScript), getFingerprints(newScript));
  const lastUnchangedBlockIndex = newBlockIndexes.slice(0, oldBlockIndex).findLast(blockIndex => blockIndex !== null) ?? -1;
  return newBlockIndexes[oldBlockIndex] ?? Math.min(lastUnchangedBlockIndex + 1, newScript.blocks.length - 1);
}

function findBlockIndexForNode(script: NarrationScript, item: NarrationItem, node: Node): number|null {
  const highlighter = createNarrationHighlighter(script, () => getItemRoot(item));
  const blockIndex = findScriptBlockIndexForNode(highlighter, node);
  disposeNarrationHighlighter(highlighter);
  return blockIndex;
}

/**
 * Where in a segment's audio a block starts. A recording needn't have every
 * block of the script in it; for one that it lacks, this is where the next
 * block that it has starts.
 */
function getBlockStartMs(timings: NarrationSegmentTimings, blockIndex: number): number {
  const blockTiming = timings.blocks.find(block => block.blockIndex >= blockIndex) ?? timings.blocks.at(-1);
  return blockTiming?.startMs ?? 0;
}

/** How far into a segment's audio to start playing it: at a block, or if that's null, a fraction of the way through what's heard of it. Never in something that's skipped. */
function getOffsetMs(
  { timings, durationMs }: LoadedSegmentAudio,
  { skips }: HeardSegmentAudio,
  blockIndex: number|null,
  fraction: number,
): number {
  const heardMs = blockIndex !== null
    ? getHeardMs(skips, getBlockStartMs(timings, blockIndex))
    : fraction * getHeardMs(skips, durationMs);
  return getTimeAfterHearing(skips, heardMs);
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Fetching ${url} failed with status ${response.status}`);
  }
  const result: T = await response.json();
  return result;
}

/**
 * How long each segment is, not counting what's skipped. Segments whose audio
 * hasn't been generated are estimated from their length, at the speaking rate
 * of the ones that have. So is how much is skipped of a segment whose audio
 * hasn't been loaded.
 */
function getSegmentDurations(
  prepared: PreparedNarration,
  voiceKey: string,
  knownDurations: Record<string, number>,
  heardAudios: Partial<Record<string, HeardSegmentAudio>>,
  skipSettings: NarrationSkipSettings,
): SegmentDuration[] {
  const { script, segments } = prepared;
  const skippedBlocks = getSkippedBlocks(prepared, skipSettings);
  const measuredSegments = segments.filter(segment => getSegmentAudioKey(voiceKey, segment._id) in knownDurations);
  const measuredMs = sum(measuredSegments.map(segment => knownDurations[getSegmentAudioKey(voiceKey, segment._id)]));
  const measuredCharacters = sum(measuredSegments.map(segment => segment.characterCount));
  const msPerCharacter = measuredCharacters > 0 ? measuredMs / measuredCharacters : DEFAULT_MS_PER_CHARACTER;
  return segments.map(segment => {
    const audioKey = getSegmentAudioKey(voiceKey, segment._id);
    const heardAudio = heardAudios[getHeardAudioKey(audioKey, skipSettings)];
    const isMeasured = audioKey in knownDurations;
    const durationMs = isMeasured ? knownDurations[audioKey] : segment.characterCount * msPerCharacter;
    if (heardAudio) {
      return { durationMs: getHeardMs(heardAudio.skips, durationMs), isEstimated: false };
    }
    const heardFraction = getHeardFraction(script, segment, skippedBlocks);
    const isPartlySkipped = heardFraction > 0 && heardFraction < 1;
    return { durationMs: durationMs * heardFraction, isEstimated: heardFraction > 0 && (!isMeasured || isPartlySkipped) };
  });
}

function locateOnTimeline(segmentDurations: number[], timelineMs: number): { segmentIndex: number, fraction: number } {
  const segmentStarts = segmentDurations.map((_, i) => sum(segmentDurations.slice(0, i)));
  const segmentIndex = Math.max(0, segmentStarts.findLastIndex((start, i) => start <= timelineMs && segmentDurations[i] > 0));
  const fraction = (timelineMs - segmentStarts[segmentIndex]) / segmentDurations[segmentIndex];
  return { segmentIndex, fraction: Math.min(Math.max(fraction, 0), 1) };
}

function stopSilence(engine: EngineState) {
  engine.stopSilence?.();
  engine.stopSilence = null;
}

function isPlaybackBlockedError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "NotAllowedError";
}

function getCommentItem({ comment, place }: NarrationCommentEntry): NarrationItem {
  return { type: "comment", commentId: comment._id, place };
}

function getNextCommentItem(
  place: NarrationCommentPlace,
  afterCommentId: string|null,
  unlockedCommentIds: ReadonlySet<string>,
): NarrationItem|null {
  const nextComment = getNextNarrationComment(place, afterCommentId, unlockedCommentIds);
  return nextComment ? getCommentItem(nextComment) : null;
}

/**
 * What narration starts with, unless the listener starts it somewhere else by
 * double-clicking: the post, or the first of the comments below it, if the
 * post isn't narrated. Null if there's nothing there to read.
 */
function getFirstItem({ postItem, postHasBody }: NarratedPost, unlockedCommentIds: ReadonlySet<string>): NarrationItem|null {
  return postHasBody ? postItem : getNextCommentItem("commentsSection", null, unlockedCommentIds);
}

/**
 * What's read after an item. Playback goes down the page: from the post into
 * the comments section, and from each comment there to the next. The
 * permalink widget is above the post, so from a comment in it playback goes
 * to the replies that the widget displays under it, and then to what
 * narration starts with.
 */
function getNextItem(item: NarrationItem, post: NarratedPost, unlockedCommentIds: ReadonlySet<string>): NarrationItem|null {
  if (item.type === "post") {
    return getNextCommentItem("commentsSection", null, unlockedCommentIds);
  }
  const nextItemInPlace = getNextCommentItem(item.place, item.commentId, unlockedCommentIds);
  return nextItemInPlace ?? (item.place === "permalinkWidget" ? getFirstItem(post, unlockedCommentIds) : null);
}

/**
 * What a double-click on an element asks to hear: the post, if it's in the
 * post's body, or the comment whose text it's part of, in the place that it
 * was double-clicked. Choosing a comment also unlocks it and the comments
 * it's nested under, so that it's read even if it would have been skipped for
 * having no karma. In the editor, double-clicking only selects a word.
 */
function findItemForElement(element: Element, postItem: NarrationPostItem): { item: NarrationItem, unlockedCommentIds: Set<string> }|null {
  if (postItem.draftVersion !== null) {
    return null;
  }
  if (element.closest(`#${POST_CONTENT_ELEMENT_ID}`)) {
    return { item: postItem, unlockedCommentIds: new Set() };
  }
  const commentEntry = findNarrationCommentForElement(element);
  if (!commentEntry || !isCommentNarratable(commentEntry.comment)) {
    return null;
  }
  return {
    item: getCommentItem(commentEntry),
    unlockedCommentIds: new Set([...commentEntry.ancestors, commentEntry.comment].map(comment => comment._id)),
  };
}

/**
 * Plays the narration of a post and then of its comments, through a single
 * audio element. Each of those (an "item") has a script of its own, divided
 * into segments. Audio for a segment is requested (and generated, if nobody
 * has listened to it in that voice before) when playback reaches it, and what
 * comes after the segment being played is requested ahead of time: the
 * segments that follow it, in its item and then in the items after, until
 * they add up to LOOKAHEAD_CHARACTERS.
 *
 * A post that someone has been recorded reading can be heard from that
 * recording instead (`recording`). Its script is then played as one segment,
 * whose audio is the recording, with timings that say when each part of the
 * script is said in it.
 *
 * A post with no text of its own (`postHasBody` is false; most shortform
 * containers) has no script, and the server won't make one. It's never an
 * item: narration starts with the first comment.
 *
 * The listener can choose to skip some of what's in the audio
 * (`skipSettings`). It's generated regardless, unless a whole segment is
 * skipped, and playback jumps over it.
 *
 * At a link to a comment, the page shows that comment in a widget above the
 * post. Narration doesn't start there, but double-clicking a comment in the
 * widget reads it there, and playback goes on from it to the post.
 */
export function useNarrationPlayback({ postId, draftVersion, postHasBody, settings, recording, skipSettings, autoScroll, playbackRate }: {
  postId: string
  /**
   * Null if the post is on its own page, rather than open in the editor. When
   * this changes, the draft has been saved with changes, and playback goes on
   * in the new version from where it was in the old one.
   */
  draftVersion: number|null
  postHasBody: boolean
  /** What to read things in. Null until the settings to use are known; no generated speech can be played before then. */
  settings: NarrationListenerSettings|null
  /** The recording to play the post from. Null to hear the post in generated speech, which is all there is for a post that nobody has been recorded reading. */
  recording: NarrationRecordingFragment|null
  skipSettings: NarrationSkipSettings
  autoScroll: boolean
  playbackRate: number
}): NarrationPlayback {
  const apolloClient = useApolloClient();
  const [preparePostNarration] = useMutation(PrepareNarrationMutation);
  const [prepareCommentNarration] = useMutation(PrepareCommentNarrationMutation);
  const [generateSegmentAudio] = useMutation(GenerateNarrationSegmentAudioMutation);
  const [alignRecording] = useMutation(AlignNarrationRecordingMutation);

  const audioRef = useRef<HTMLAudioElement|null>(null);
  const engineRef = useRef<EngineState>({
    prepared: new Map(),
    segmentAudios: new Map(),
    pauses: new Map(),
    loadedSegment: null,
    skipTimer: undefined,
    commandToken: 0,
    lookaheadToken: 0,
    pendingTarget: null,
    highlighter: null,
    highlighterItemKey: null,
    stopSilence: null,
    lastUserScrollAt: 0,
    unlockedCommentIds: new Set(),
  });

  const postItem = useMemo((): NarrationPostItem => ({ type: "post", postId, draftVersion }), [postId, draftVersion]);

  const [phase, setPhase] = useState<NarrationPhase>("idle");
  const [statusMessage, setStatusMessage] = useState<string|null>(null);
  const [errorMessage, setErrorMessage] = useState<string|null>(null);
  const [currentItem, setCurrentItem] = useState<NarrationItem>(postItem);
  /** The scripts that have been loaded. Keyed like EngineState.prepared. */
  const [preparedByKey, setPreparedByKey] = useState<Partial<Record<string, PreparedNarration>>>({});
  /** How long each segment's audio is, for those that have been generated. Keyed like EngineState.segmentAudios. */
  const [knownDurations, setKnownDurations] = useState<Record<string, number>>({});
  /** What's heard of the audio that's been loaded. Keyed by getHeardAudioKey. */
  const [heardAudios, setHeardAudios] = useState<Partial<Record<string, HeardSegmentAudio>>>({});
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  /** How far into the segment's audio playback is, counting what was skipped */
  const [segmentTimeMs, setSegmentTimeMs] = useState(0);

  const sound = useMemo((): NarrationSound => ({ settings, postRecording: recording, skipSettings }), [settings, recording, skipSettings]);
  const soundKey = getSoundKey(sound);
  const prepared = preparedByKey[getPreparedKey(currentItem, getItemRecording(currentItem, sound))] ?? null;
  const postPrepared = preparedByKey[getPreparedKey(postItem, recording)] ?? null;
  const voiceKey = getVoiceKey(currentItem, sound);
  const postVoiceKey = getVoiceKey(postItem, sound);

  const estimatedSegmentDurations = useMemo(
    () => (prepared && voiceKey) ? getSegmentDurations(prepared, voiceKey, knownDurations, heardAudios, skipSettings) : null,
    [prepared, voiceKey, knownDurations, heardAudios, skipSettings],
  );
  const segmentDurations = useMemo(() => estimatedSegmentDurations?.map(segment => segment.durationMs) ?? null, [estimatedSegmentDurations]);
  const durationIsEstimated = !!estimatedSegmentDurations?.some(segment => segment.isEstimated);

  const currentSegment = prepared?.segments.at(currentSegmentIndex);
  const currentHeardAudio = (currentSegment && voiceKey)
    ? heardAudios[getHeardAudioKey(getSegmentAudioKey(voiceKey, currentSegment._id), skipSettings)]
    : undefined;
  const heardSegmentTimeMs = getHeardMs(currentHeardAudio?.skips ?? [], segmentTimeMs);
  const positionMs = segmentDurations ? sum(segmentDurations.slice(0, currentSegmentIndex)) + heardSegmentTimeMs : 0;
  const durationMs = segmentDurations ? sum(segmentDurations) : null;

  const latestRef = useRef({ sound, currentItem, prepared, segmentDurations, positionMs, playbackRate, autoScroll, phase });
  latestRef.current = { sound, currentItem, prepared, segmentDurations, positionMs, playbackRate, autoScroll, phase };

  const requestNarrationScript = useCallback(async (item: NarrationItem): Promise<NarrationScriptFragment|null|undefined> => {
    if (item.type === "post") {
      const { data } = await preparePostNarration({ variables: { postId: item.postId } });
      return data?.prepareNarration;
    }
    const { data } = await prepareCommentNarration({ variables: { commentId: item.commentId } });
    return data?.prepareCommentNarration;
  }, [preparePostNarration, prepareCommentNarration]);

  /** Loads an item's script, as it's divided for what the item is heard in: `itemRecording` is the recording that it's heard from, if it is */
  const ensurePrepared = useCallback((item: NarrationItem, itemRecording: NarrationRecordingFragment|null): Promise<PreparedNarration> => {
    const engine = engineRef.current;
    const preparedKey = getPreparedKey(item, itemRecording);
    const alreadyPreparing = engine.prepared.get(preparedKey);
    if (alreadyPreparing) {
      return alreadyPreparing;
    }
    const preparing = (async () => {
      const narrationScript = await requestNarrationScript(item);
      if (!narrationScript?.scriptUrl) {
        throw new Error("Preparing the narration didn't return a finished script");
      }
      const script = await fetchJson<NarrationScript>(narrationScript.scriptUrl);
      const segments = itemRecording ? [getWholeScriptSegment(narrationScript, script)] : narrationScript.segments;
      const result: PreparedNarration = {
        narrationScriptId: narrationScript._id,
        segments,
        script,
        skippableBlocks: narrationScript.skippableBlocks,
        isRecording: !!itemRecording,
      };
      if (itemRecording) {
        const recordingAudioKey = getSegmentAudioKey(getRecordingVoiceKey(itemRecording), segments[0]._id);
        setKnownDurations(durations => ({ ...durations, [recordingAudioKey]: itemRecording.durationMs }));
      }
      setPreparedByKey(preparedItems => ({ ...preparedItems, [preparedKey]: result }));
      return result;
    })();
    engine.prepared.set(preparedKey, preparing);
    preparing.catch(() => {
      if (engine.prepared.get(preparedKey) === preparing) {
        engine.prepared.delete(preparedKey);
      }
    });
    return preparing;
  }, [requestNarrationScript]);

  /**
   * Asks the server for a segment's audio: the recording, if that's what the
   * segment's item is heard from, which has the same audio whatever script
   * it's played with and timings that are for one script. Otherwise, speech
   * in the voice that the listener hears the item in.
   */
  const requestSegmentAudio = useCallback(async (
    { item, preparedNarration, segmentIndex }: PreparedSegment,
    playedSound: NarrationSound,
  ): Promise<FinishedSegmentAudio> => {
    const itemRecording = getItemRecording(item, playedSound);
    if (itemRecording) {
      const { data } = await alignRecording({ variables: { narrationScriptId: preparedNarration.narrationScriptId } });
      const timingsUrl = data?.alignNarrationRecording.timingsUrl;
      if (!timingsUrl) {
        throw new Error("Aligning the recording didn't return finished timings");
      }
      return { audioUrl: itemRecording.audioUrl, timingsUrl, durationMs: itemRecording.durationMs };
    }
    if (!playedSound.settings) {
      throw new Error("The voices to read things in aren't known yet");
    }
    const { data } = await generateSegmentAudio({ variables: {
      narrationSegmentId: preparedNarration.segments[segmentIndex]._id,
      voice: getVoiceChoice(item, playedSound.settings),
    } });
    const audio = data?.generateNarrationSegmentAudio;
    if (!audio) {
      throw new Error("Generating audio returned nothing");
    }
    return getFinishedSegmentAudio(audio);
  }, [alignRecording, generateSegmentAudio]);

  const loadSegmentAudio = useCallback((preparedSegment: PreparedSegment, playedSound: NarrationSound): Promise<LoadedSegmentAudio> => {
    const engine = engineRef.current;
    const { item, preparedNarration, segmentIndex } = preparedSegment;
    const itemVoiceKey = getVoiceKey(item, playedSound);
    if (!itemVoiceKey) {
      return Promise.reject(new Error("The voices to read things in aren't known yet"));
    }
    const audioKey = getSegmentAudioKey(itemVoiceKey, preparedNarration.segments[segmentIndex]._id);
    const alreadyLoading = engine.segmentAudios.get(audioKey);
    if (alreadyLoading) {
      return alreadyLoading;
    }
    const loading = (async () => {
      const { audioUrl, timingsUrl, durationMs } = await requestSegmentAudio(preparedSegment, playedSound);
      const timings = await fetchJson<NarrationSegmentTimings>(timingsUrl);
      setKnownDurations(durations => ({ ...durations, [audioKey]: durationMs }));
      return { voiceKey: itemVoiceKey, audioUrl, durationMs, timings };
    })();
    engine.segmentAudios.set(audioKey, loading);
    loading.catch(() => {
      if (engine.segmentAudios.get(audioKey) === loading) {
        engine.segmentAudios.delete(audioKey);
      }
    });
    return loading;
  }, [requestSegmentAudio]);

  /** The pauses in a segment's audio. If they can't be found, that's reported, and there are none: the timings are then all there is to go by. */
  const loadPauses = useCallback((audioUrl: string): Promise<NarrationPause[]> => {
    const { pauses } = engineRef.current;
    const alreadyLoading = pauses.get(audioUrl);
    if (alreadyLoading) {
      return alreadyLoading;
    }
    const loading = findPauses(audioUrl).catch((error: unknown) => {
      captureException(error);
      return [];
    });
    pauses.set(audioUrl, loading);
    return loading;
  }, []);

  /**
   * Works out what's heard of a segment, once its audio has been loaded. The
   * pauses in a recording aren't looked for: it can be hours long, which is
   * too much to decode, and its timings are closer than generated speech's.
   */
  const loadHeardAudio = useCallback(async (
    preparedSegment: PreparedSegment,
    { voiceKey: audioVoiceKey, audioUrl, durationMs, timings }: LoadedSegmentAudio,
    playedSkipSettings: NarrationSkipSettings,
  ): Promise<HeardSegmentAudio> => {
    const { preparedNarration, segmentIndex } = preparedSegment;
    const audioKey = getSegmentAudioKey(audioVoiceKey, preparedNarration.segments[segmentIndex]._id);
    const hasSkips = getSegmentHeardFraction(preparedSegment, playedSkipSettings) < 1;
    const pauses = (hasSkips && !preparedNarration.isRecording) ? await loadPauses(audioUrl) : [];
    const heardAudio = getHeardSegmentAudio(timings, durationMs, getSkippedBlocks(preparedNarration, playedSkipSettings), pauses);
    setHeardAudios(audios => ({ ...audios, [getHeardAudioKey(audioKey, playedSkipSettings)]: heardAudio }));
    return heardAudio;
  }, [loadPauses]);

  /**
   * What's played after a segment: the next segment of its item that has
   * anything in it to hear, or the first segment of the next item (which
   * always does, because it starts by introducing the item). Null at the end
   * of the narration.
   */
  const findFollowingSegment = useCallback(async (
    { item, preparedNarration, segmentIndex }: PreparedSegment,
    playedSound: NarrationSound,
  ): Promise<PreparedSegment|null> => {
    const nextSegmentIndex = preparedNarration.segments.findIndex((_, i) =>
      i > segmentIndex && getSegmentHeardFraction({ item, preparedNarration, segmentIndex: i }, playedSound.skipSettings) > 0
    );
    if (nextSegmentIndex >= 0) {
      return { item, preparedNarration, segmentIndex: nextSegmentIndex };
    }
    const nextItem = getNextItem(item, { postItem, postHasBody }, engineRef.current.unlockedCommentIds);
    const nextPreparedNarration = nextItem ? await ensurePrepared(nextItem, getItemRecording(nextItem, playedSound)) : null;
    if (!nextItem || !nextPreparedNarration || nextPreparedNarration.segments.length === 0) {
      return null;
    }
    return { item: nextItem, preparedNarration: nextPreparedNarration, segmentIndex: 0 };
  }, [ensurePrepared, postItem, postHasBody]);

  /**
   * Requests what will be played after a segment, so that it's ready by then:
   * the segments that follow it, one at a time, until LOOKAHEAD_CHARACTERS of
   * them are ready or on their way. Stops if it's called again in the
   * meantime, for what follows another segment.
   */
  const loadWhatFollows = useCallback(async (playedSegment: PreparedSegment, playedSound: NarrationSound) => {
    const engine = engineRef.current;
    const lookaheadToken = ++engine.lookaheadToken;
    let lastRequested = playedSegment;
    let charactersAhead = 0;
    while (charactersAhead < LOOKAHEAD_CHARACTERS) {
      const following = await findFollowingSegment(lastRequested, playedSound);
      if (!following || lookaheadToken !== engine.lookaheadToken) {
        return;
      }
      const followingAudio = await loadSegmentAudio(following, playedSound);
      void loadHeardAudio(following, followingAudio, playedSound.skipSettings);
      const { characterCount } = following.preparedNarration.segments[following.segmentIndex];
      charactersAhead += characterCount * getSegmentHeardFraction(following, playedSound.skipSettings);
      lastRequested = following;
    }
  }, [findFollowingSegment, loadSegmentAudio, loadHeardAudio]);

  /** Makes an item the one that the player shows the timeline of. A comment is also expanded, if it wasn't. */
  const showItem = useCallback((item: NarrationItem) => {
    if (getItemKey(item) !== getItemKey(latestRef.current.currentItem)) {
      setCurrentItem(item);
      setCurrentSegmentIndex(0);
      setSegmentTimeMs(0);
    }
    setNarrationFocusedComment(item.type === "comment" ? findNarrationComment(item.place, item.commentId) : null);
  }, []);

  const playFrom = useCallback(async (target: PlaybackTarget) => {
    const engine = engineRef.current;
    const audioElement = audioRef.current;
    const playedSound = latestRef.current.sound;
    const targetRecording = getItemRecording(target.item, playedSound);
    if (!audioElement || !getVoiceKey(target.item, playedSound)) {
      return;
    }
    const commandToken = ++engine.commandToken;
    engine.pendingTarget = target;
    audioElement.pause();
    setPhase("loading");
    setErrorMessage(null);
    showItem(target.item);

    try {
      setStatusMessage("Preparing narration…");
      const preparedNarration = await ensurePrepared(target.item, targetRecording);
      if (commandToken !== engine.commandToken) {
        return;
      }
      const { segmentIndex, blockIndex, fraction } = locateInScript(preparedNarration, target);
      if (segmentIndex < 0 || segmentIndex >= preparedNarration.segments.length) {
        throw new Error("That part of the page isn't in the narration");
      }
      const targetSegment = { item: target.item, preparedNarration, segmentIndex };
      const targetIsHeard = getSegmentHeardFraction(targetSegment, playedSound.skipSettings) > 0;
      const playedSegment = targetIsHeard ? targetSegment : await findFollowingSegment(targetSegment, playedSound);
      if (commandToken !== engine.commandToken) {
        return;
      }
      if (!playedSegment) {
        engine.pendingTarget = null;
        setStatusMessage(null);
        setPhase("ended");
        return;
      }
      showItem(playedSegment.item);

      setStatusMessage(targetRecording ? "Loading recording…" : "Generating audio…");
      const loadingSegmentAudio = loadSegmentAudio(playedSegment, playedSound);
      // What follows is requested along with the segment, not once the segment
      // has arrived. An item's first segment is short, and generating the long
      // one after it can take longer than the first takes to play.
      // A failure here will come up again, and be reported, when playback gets there.
      void loadWhatFollows(playedSegment, playedSound).catch(() => {});
      const segmentAudio = await loadingSegmentAudio;
      const heardAudio = await loadHeardAudio(playedSegment, segmentAudio, playedSound.skipSettings);
      if (commandToken !== engine.commandToken) {
        return;
      }
      const offsetMs = targetIsHeard
        ? getOffsetMs(segmentAudio, heardAudio, blockIndex, fraction)
        : getTimeAfterHearing(heardAudio.skips, 0);

      if (engine.loadedSegment?.audio.audioUrl !== segmentAudio.audioUrl) {
        audioElement.src = segmentAudio.audioUrl;
      }
      engine.loadedSegment = {
        ...playedSegment,
        audio: segmentAudio,
        heardAudio,
      };
      engine.pendingTarget = null;
      audioElement.currentTime = offsetMs / 1000;
      audioElement.defaultPlaybackRate = latestRef.current.playbackRate;
      audioElement.playbackRate = latestRef.current.playbackRate;
      setCurrentSegmentIndex(playedSegment.segmentIndex);
      setSegmentTimeMs(offsetMs);
      setStatusMessage(null);

      await audioElement.play();
    } catch (error) {
      if (commandToken !== engine.commandToken) {
        return;
      }
      setStatusMessage(null);
      if (isPlaybackBlockedError(error)) {
        // The browser wouldn't start playback without a click; the audio is
        // loaded, so pressing play again will work.
        setPhase("paused");
        return;
      }
      setPhase("error");
      setErrorMessage(error instanceof Error ? error.message : String(error));
    }
  }, [ensurePrepared, findFollowingSegment, loadSegmentAudio, loadHeardAudio, loadWhatFollows, showItem]);

  /** Goes on from the end of a segment to what's played after it, if there's anything left */
  const playWhatFollows = useCallback(() => {
    const { loadedSegment, unlockedCommentIds } = engineRef.current;
    if (!loadedSegment) {
      return;
    }
    const nextSegmentIndex = loadedSegment.segmentIndex + 1;
    const nextItem = getNextItem(loadedSegment.item, { postItem, postHasBody }, unlockedCommentIds);
    if (nextSegmentIndex < loadedSegment.preparedNarration.segments.length) {
      void playFrom({ item: loadedSegment.item, position: { type: "fraction", segmentIndex: nextSegmentIndex, fraction: 0 } });
    } else if (nextItem) {
      void playFrom({ item: nextItem, position: startOfItem });
    } else {
      // The rest of the audio is still to come, if this is because it's skipped
      audioRef.current?.pause();
      setPhase("ended");
    }
  }, [playFrom, postItem, postHasBody]);

  /**
   * If playback has got to something that's skipped, jumps past it, and
   * otherwise sets a timer for when it will. The audio element's own events
   * aren't enough for this: it only says that time has passed about four
   * times a second, by when the start of what's skipped could be heard. They
   * do correct the timer, because this is called for each of them.
   */
  const followSkips = useCallback(() => {
    const engine = engineRef.current;
    const { loadedSegment } = engine;
    const audioElement = audioRef.current;
    window.clearTimeout(engine.skipTimer);
    if (!loadedSegment || !audioElement || audioElement.paused) {
      return;
    }
    const timeMs = audioElement.currentTime * 1000;
    const skip = loadedSegment.heardAudio.skips.find(({ endMs }) => timeMs < endMs - SKIP_END_TOLERANCE_MS);
    if (!skip) {
      return;
    }
    if (timeMs < skip.startMs) {
      engine.skipTimer = window.setTimeout(followSkips, (skip.startMs - timeMs) / audioElement.playbackRate);
    } else if (skip.endMs < loadedSegment.audio.durationMs) {
      audioElement.currentTime = skip.endMs / 1000;
    } else {
      playWhatFollows();
    }
  }, [playWhatFollows]);

  const updateHighlight = useCallback(() => {
    const engine = engineRef.current;
    const audioElement = audioRef.current;
    const loadedSegment = engine.loadedSegment;
    if (!engine.highlighter || !loadedSegment || !audioElement || getItemKey(loadedSegment.item) !== engine.highlighterItemKey) {
      return;
    }
    const newPositionRect = updateNarrationHighlight(
      engine.highlighter,
      loadedSegment.heardAudio.timings,
      audioElement.currentTime * 1000,
    );
    const readerScrolledRecently = Date.now() - engine.lastUserScrollAt < USER_SCROLL_GRACE_MS;
    if (newPositionRect && latestRef.current.autoScroll && !readerScrolledRecently) {
      scrollToNarrationPosition(newPositionRect);
    }
  }, []);

  const play = useCallback(() => {
    const engine = engineRef.current;
    const audioElement = audioRef.current;
    if (!audioElement) {
      return;
    }
    const loadedSegment = engine.loadedSegment;
    const loadedAudioIsCurrent = !!loadedSegment && loadedSegment.audio.voiceKey === getVoiceKey(loadedSegment.item, latestRef.current.sound);
    if (engine.pendingTarget) {
      void playFrom(engine.pendingTarget);
    } else if (loadedAudioIsCurrent && latestRef.current.phase !== "ended") {
      void audioElement.play();
    } else {
      engine.unlockedCommentIds = new Set();
      const firstItem = getFirstItem({ postItem, postHasBody }, engine.unlockedCommentIds);
      if (firstItem) {
        void playFrom({ item: firstItem, position: startOfItem });
      } else {
        setPhase("error");
        setErrorMessage("There are no comments here to read");
      }
    }
  }, [playFrom, postItem, postHasBody]);

  const pause = useCallback(() => {
    const engine = engineRef.current;
    engine.commandToken++;
    // The silence is stopped first, so that the narration's audio is the last
    // thing to stop playing. Chrome keeps its media notification, whose play
    // button (like a headset's) resumes the narration, only for what stopped
    // last; if that were the silence, which is then unloaded, the
    // notification would go.
    stopSilence(engine);
    audioRef.current?.pause();
    setStatusMessage(null);
    setPhase(currentPhase => currentPhase === "idle" ? "idle" : "paused");
  }, []);

  const seekTo = useCallback((timelineMs: number) => {
    const audioElement = audioRef.current;
    const { currentItem: shownItem, segmentDurations: durations, sound: playedSound } = latestRef.current;
    if (!audioElement || !durations) {
      return;
    }
    const { segmentIndex, fraction } = locateOnTimeline(durations, timelineMs);
    const loadedSegment = engineRef.current.loadedSegment;
    const soughtSegmentIsLoaded = !!loadedSegment
      && getItemKey(loadedSegment.item) === getItemKey(shownItem)
      && loadedSegment.segmentIndex === segmentIndex
      && loadedSegment.audio.voiceKey === getVoiceKey(shownItem, playedSound);
    if (loadedSegment && soughtSegmentIsLoaded) {
      audioElement.currentTime = getOffsetMs(loadedSegment.audio, loadedSegment.heardAudio, null, fraction) / 1000;
    } else {
      void playFrom({ item: shownItem, position: { type: "fraction", segmentIndex, fraction } });
    }
  }, [playFrom]);

  const skip = useCallback((deltaMs: number) => {
    seekTo(Math.max(0, latestRef.current.positionMs + deltaMs));
  }, [seekTo]);

  const audioEventHandlers = useMemo(() => ({
    onPlaying: () => {
      setPhase("playing");
      followSkips();
    },
    onPause: () => {
      if (!audioRef.current?.ended) {
        setPhase(currentPhase => currentPhase === "playing" ? "paused" : currentPhase);
      }
    },
    onEnded: playWhatFollows,
    onTimeUpdate: () => {
      setSegmentTimeMs((audioRef.current?.currentTime ?? 0) * 1000);
      followSkips();
    },
    onRateChange: followSkips,
    onSeeked: () => {
      // Seeking back after the narration has finished means there's something
      // left to play, so the next press of play should resume from here
      // rather than start over.
      if (!audioRef.current?.ended) {
        setPhase(currentPhase => currentPhase === "ended" ? "paused" : currentPhase);
      }
      followSkips();
      updateHighlight();
    },
    onError: () => {
      setPhase("error");
      setErrorMessage("The audio couldn't be loaded");
    },
  }), [playWhatFollows, followSkips, updateHighlight]);

  /** The block of the old version of a draft that's being read, or that will be when playback goes on. Null if playback hasn't started, or has finished. */
  const findCurrentBlockIndex = useCallback((oldPrepared: PreparedNarration): number|null => {
    const { pendingTarget, loadedSegment } = engineRef.current;
    if (pendingTarget) {
      const { segmentIndex, blockIndex } = locateInScript(oldPrepared, pendingTarget);
      return blockIndex ?? oldPrepared.segments[segmentIndex].startBlockIndex;
    }
    if (!loadedSegment || latestRef.current.phase === "ended") {
      return null;
    }
    const timeMs = (audioRef.current?.currentTime ?? 0) * 1000;
    return findBlockTimingAt(loadedSegment.audio.timings, timeMs)?.blockIndex ?? null;
  }, []);

  /**
   * Moves the player from the old version of a draft to one that has just been
   * prepared. The old version goes on playing until then. If it's paused, it
   * stays paused, and will go on in the new version.
   */
  const moveToNewVersion = useCallback((newPrepared: PreparedNarration) => {
    const engine = engineRef.current;
    const { currentItem: oldItem, prepared: oldPrepared, phase: oldPhase } = latestRef.current;
    if (oldItem.type !== "post" || getItemKey(oldItem) === getItemKey(postItem)) {
      return;
    }
    const oldBlockIndex = oldPrepared ? findCurrentBlockIndex(oldPrepared) : null;
    const target: PlaybackTarget|null = (oldPrepared && oldBlockIndex !== null)
      ? { item: postItem, position: { type: "block", blockIndex: findBlockIndexInNewVersion(oldPrepared.script, newPrepared.script, oldBlockIndex) } }
      : null;
    setErrorMessage(null);
    if (isNarrationInProgress(oldPhase)) {
      void playFrom(target ?? { item: postItem, position: startOfItem });
      return;
    }
    engine.pendingTarget = target;
    showItem(postItem);
    setCurrentSegmentIndex(target ? locateInScript(newPrepared, target).segmentIndex : 0);
    setPhase(currentPhase => target ? "paused" : currentPhase);
  }, [findCurrentBlockIndex, playFrom, postItem, showItem]);

  // The post's script is loaded as soon as the player opens, rather than when
  // play is first pressed, so that the timeline shows the narration's length
  // and double-clicking a paragraph works straight away. So is the script of
  // each new version of a draft.
  useEffect(() => {
    if (!postHasBody) {
      return;
    }
    let isCurrent = true;
    ensurePrepared(postItem, recording).then(newPrepared => {
      if (isCurrent) {
        moveToNewVersion(newPrepared);
      }
    }).catch((error: unknown) => {
      setPhase(currentPhase => currentPhase === "idle" ? "error" : currentPhase);
      setErrorMessage(error instanceof Error ? error.message : String(error));
    });
    return () => {
      isCurrent = false;
    };
  }, [ensurePrepared, moveToNewVersion, postItem, postHasBody, recording]);

  const narrationInProgress = isNarrationInProgress(phase);
  useEffect(() => {
    if (!narrationInProgress) {
      return;
    }
    const engine = engineRef.current;
    engine.stopSilence = playSilence();
    return () => stopSilence(engine);
  }, [narrationInProgress]);

  useEffect(() => {
    const audioElement = audioRef.current;
    if (audioElement) {
      // Loading a new source resets playbackRate to defaultPlaybackRate
      audioElement.defaultPlaybackRate = playbackRate;
      audioElement.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Find out which of the post's segments already have audio in the voice
  // that it's to be read in, so that the timeline can use their real lengths.
  // (A recording's length is known from the start.)
  useEffect(() => {
    const voiceSettings = latestRef.current.sound.settings;
    if (!postPrepared || !voiceSettings || !postVoiceKey || recording) {
      return;
    }
    let isCurrent = true;
    void apolloClient.query({
      query: NarrationSegmentAudiosQuery,
      variables: { narrationScriptId: postPrepared.narrationScriptId, voice: getVoiceChoice(postItem, voiceSettings) },
      fetchPolicy: "network-only",
    }).then(({ data }) => {
      if (!isCurrent) {
        return;
      }
      const existingDurations = Object.fromEntries((data?.narrationSegmentAudios ?? []).map(
        audio => [getSegmentAudioKey(postVoiceKey, audio.narrationSegmentId), getFinishedSegmentAudio(audio).durationMs]
      ));
      setKnownDurations(durations => ({ ...existingDurations, ...durations }));
    });
    return () => {
      isCurrent = false;
    };
  }, [apolloClient, postPrepared, postItem, postVoiceKey, recording]);

  // When a change of settings changes the voice of what's being read, or the
  // listener changes between the post's recording and generated speech while
  // the post is being read, continue from the block being read, in what it's
  // now to be heard in.
  useEffect(() => {
    const { loadedSegment, pendingTarget } = engineRef.current;
    const audioElement = audioRef.current;
    if (!soundKey || !audioElement) {
      return;
    }
    if (pendingTarget) {
      if (latestRef.current.phase === "loading") {
        void playFrom(pendingTarget);
      }
      return;
    }
    if (!loadedSegment || loadedSegment.audio.voiceKey === getVoiceKey(loadedSegment.item, latestRef.current.sound)) {
      return;
    }
    const currentBlock = findBlockTimingAt(loadedSegment.audio.timings, audioElement.currentTime * 1000);
    if (currentBlock) {
      void playFrom({ item: loadedSegment.item, position: { type: "block", blockIndex: currentBlock.blockIndex } });
    }
  }, [soundKey, playFrom]);

  // When the listener changes what's skipped, the change is made to the
  // segment that's loaded. The ones after it are loaded with it made.
  useEffect(() => {
    const engine = engineRef.current;
    const { loadedSegment, pendingTarget } = engine;
    if (pendingTarget && latestRef.current.phase === "loading") {
      void playFrom(pendingTarget);
    }
    if (!loadedSegment || pendingTarget) {
      return;
    }
    let isCurrent = true;
    void loadHeardAudio(loadedSegment, loadedSegment.audio, skipSettings).then(heardAudio => {
      if (isCurrent) {
        loadedSegment.heardAudio = heardAudio;
        followSkips();
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [skipSettings, playFrom, loadHeardAudio, followSkips]);

  useEffect(() => {
    if (!prepared) {
      return;
    }
    const engine = engineRef.current;
    const highlighter = createNarrationHighlighter(prepared.script, () => getItemRoot(currentItem));
    engine.highlighter = highlighter;
    engine.highlighterItemKey = getItemKey(currentItem);
    return () => {
      disposeNarrationHighlighter(highlighter);
      engine.highlighter = null;
      engine.highlighterItemKey = null;
    };
  }, [prepared, currentItem]);

  useEffect(() => {
    const engine = engineRef.current;
    const jumpToDoubleClickedPlace = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const clickedItem = target ? findItemForElement(target, postItem) : null;
      if (!target || !clickedItem) {
        return;
      }
      // Double-clicking text selects a word, which says where the click was
      // more precisely than the element it landed on does. Double-clicking an
      // image selects nothing, and leaves any earlier selection in place.
      const clickedNode = target instanceof HTMLImageElement ? target : (window.getSelection()?.anchorNode ?? target);

      // In what's already showing, a double-click that isn't on anything
      // that's narrated (in the space between paragraphs, say) does nothing.
      // In a comment that playback hasn't been to, it starts the comment.
      const shownItemHighlighter = getItemKey(clickedItem.item) === engine.highlighterItemKey ? engine.highlighter : null;
      const blockIndex = shownItemHighlighter ? findScriptBlockIndexForNode(shownItemHighlighter, clickedNode) : null;
      if (shownItemHighlighter && blockIndex === null) {
        return;
      }
      engine.unlockedCommentIds = clickedItem.unlockedCommentIds;
      void playFrom({
        item: clickedItem.item,
        position: blockIndex !== null ? { type: "block", blockIndex } : { type: "node", node: clickedNode },
      });
    };
    document.addEventListener("dblclick", jumpToDoubleClickedPlace);
    return () => document.removeEventListener("dblclick", jumpToDoubleClickedPlace);
  }, [playFrom, postItem]);

  useEffect(() => {
    if (phase !== "playing") {
      return;
    }
    let animationFrame = requestAnimationFrame(function highlightEachFrame() {
      updateHighlight();
      animationFrame = requestAnimationFrame(highlightEachFrame);
    });
    return () => cancelAnimationFrame(animationFrame);
  }, [phase, updateHighlight]);

  useEffect(() => {
    const engine = engineRef.current;
    const noteUserScroll = () => {
      engine.lastUserScrollAt = Date.now();
    };
    const noteKeyPress = (event: KeyboardEvent) => {
      if (scrollKeys.has(event.key) || isInEditableText(event.target)) {
        noteUserScroll();
      }
    };
    window.addEventListener("wheel", noteUserScroll, { passive: true });
    window.addEventListener("touchmove", noteUserScroll, { passive: true });
    // Captured, because the editor stops some key presses from propagating
    window.addEventListener("keydown", noteKeyPress, { capture: true });
    return () => {
      window.removeEventListener("wheel", noteUserScroll);
      window.removeEventListener("touchmove", noteUserScroll);
      window.removeEventListener("keydown", noteKeyPress, { capture: true });
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    const audioElement = audioRef.current;
    return () => {
      engine.commandToken++;
      engine.lookaheadToken++;
      audioElement?.pause();
      setNarrationFocusedComment(null);
    };
  }, []);

  return {
    audioRef,
    audioEventHandlers,
    phase,
    statusMessage,
    errorMessage,
    currentItem,
    positionMs,
    durationMs,
    durationIsEstimated,
    play,
    pause,
    seekTo,
    skip,
  };
}
