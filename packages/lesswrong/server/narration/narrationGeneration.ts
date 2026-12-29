import { put } from "@vercel/blob";
import { loadByIds } from "@/lib/loaders";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { isCommentNarratable } from "@/lib/narration/narratableComments";
import type { NarrationScript, NarrationSegmentTimings, NarrationVoiceSettings } from "@/lib/narration/narrationTypes";
import NarrationRecordingAlignments from "@/server/collections/narrationRecordingAlignments/collection";
import NarrationScripts from "@/server/collections/narrationScripts/collection";
import NarrationSegments from "@/server/collections/narrationSegments/collection";
import NarrationSegmentAudios from "@/server/collections/narrationSegmentAudios/collection";
import { alignRecordingWithText, NARRATION_AUDIO_CONTENT_TYPE, synthesizeSpeechWithTimestamps } from "./elevenLabs";
import { getOrGenerate, type ClaimedGeneration } from "./generationClaims";
import { getSpokenUserName } from "./namePronunciation";
import {
  buildNarrationScript,
  getCommentIntroduction,
  getNarrationSegmentText,
  getPostIntroduction,
  haveSameSpeech,
  NARRATION_PREPROCESSOR_VERSION,
  type NarrationDocumentInfo,
  type PreviousNarration,
} from "./narrationScript";
import { buildRecordingTimings, buildSegmentTimings } from "./narrationTimings";
import { getDefaultListenerVoiceId, getUserNarrationVoiceId } from "./narrationVoices";

/** How much of the text before and after a segment the speech model is given as context */
const CONTEXT_CHARACTERS = 1000;
/** What's said in place of the name of an author who isn't shown */
export const ANONYMOUS_AUTHOR_NAME = "an anonymous user";
/** Building a script can mean describing dozens of images and reading out hundreds of equations */
const SCRIPT_ABANDONED_AFTER_MS = 5 * 60 * 1000;
const SEGMENT_AUDIO_ABANDONED_AFTER_MS = 2 * 60 * 1000;
/** A recording can be hours long, and all of it is sent to be aligned */
const RECORDING_ALIGNMENT_ABANDONED_AFTER_MS = 10 * 60 * 1000;

export interface FinishedNarrationScript extends DbNarrationScript {
  scriptUrl: string
}

export interface FinishedNarrationSegmentAudio extends DbNarrationSegmentAudio {
  audioUrl: string
  timingsUrl: string
  durationMs: number
}

export interface FinishedNarrationRecordingAlignment extends DbNarrationRecordingAlignment {
  timingsUrl: string
}

interface NarrationScriptKey {
  revisionId: string
  documentInfo: NarrationDocumentInfo
  context: ResolverContext
}

interface SegmentAudioKey {
  segment: DbNarrationSegment
  narrationScript: FinishedNarrationScript
  settings: NarrationVoiceSettings
  context: ResolverContext
  /** Whose request this is. Null if they aren't logged in, or it's for a podcast episode. */
  currentUser: DbUser|null
}

interface RecordingAlignmentKey {
  recording: DbNarrationRecording
  narrationScript: FinishedNarrationScript
}

export async function storeNarrationFile(pathname: string, body: string|Buffer, contentType: string): Promise<string> {
  const { url } = await put(pathname, body, { access: "public", contentType, addRandomSuffix: true });
  return url;
}

export async function fetchNarrationFile(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Fetching narration file ${url} failed with status ${response.status}`);
  }
  return response;
}

async function fetchNarrationScript(scriptUrl: string): Promise<NarrationScript> {
  const response = await fetchNarrationFile(scriptUrl);
  const script: NarrationScript = await response.json();
  return script;
}

async function fetchNarrationTimings(timingsUrl: string): Promise<NarrationSegmentTimings> {
  const response = await fetchNarrationFile(timingsUrl);
  const timings: NarrationSegmentTimings = await response.json();
  return timings;
}

/**
 * A user, if anyone may see whose account it is. (A deleted account is hidden
 * from most.) Narration is shared by everyone who listens, so it only gives
 * away who someone is, by their name or by their voice, if every listener
 * could see that on the page.
 */
async function getPubliclyVisibleUser(user: DbUser|null, context: ResolverContext): Promise<DbUser|null> {
  const userAsSeenByAnyone = await accessFilterSingle(null, "Users", user, context);
  return userAsSeenByAnyone ? user : null;
}

/**
 * The author that the page says a post or a comment is by (see PostsAuthors
 * and CommentUserName). Null if it hides its author, or the author's account
 * isn't visible.
 */
async function getShownAuthor(document: Pick<DbPost|DbComment, "userId"|"hideAuthor">, context: ResolverContext): Promise<DbUser|null> {
  const author = document.hideAuthor ? null : await context.loaders.Users.load(document.userId);
  return await getPubliclyVisibleUser(author, context);
}

/** What a script calls an author: their name, or if the page doesn't show who they are (`shownAuthor` is null), nobody in particular */
function getSpokenAuthorName(shownAuthor: DbUser|null, context: ResolverContext): string {
  return shownAuthor ? getSpokenUserName(shownAuthor, context.forumType) : ANONYMOUS_AUTHOR_NAME;
}

/**
 * A post's byline, as its page shows it to anyone: the author (null if the
 * page doesn't show who that is), and then the coauthors whose accounts are
 * visible.
 */
export async function getPublicByline(post: DbPost, context: ResolverContext): Promise<Array<DbUser|null>> {
  const coauthors = await loadByIds(context, "Users", post.coauthorUserIds);
  const shownCoauthors = await Promise.all(coauthors.map(coauthor => getPubliclyVisibleUser(coauthor, context)));
  return [
    await getShownAuthor(post, context),
    ...shownCoauthors.flatMap(coauthor => coauthor ? [coauthor] : []),
  ];
}

async function getPostDocumentInfo(post: DbPost, context: ResolverContext): Promise<NarrationDocumentInfo> {
  const byline = await getPublicByline(post, context);
  return {
    introduction: getPostIntroduction(post.title, byline.map(author => getSpokenAuthorName(author, context))),
    postTitle: post.title,
  };
}

async function getCommentDocumentInfo(comment: DbComment, context: ResolverContext): Promise<NarrationDocumentInfo> {
  const [author, parentComment, post] = await Promise.all([
    context.loaders.Users.load(comment.userId),
    comment.parentCommentId ? context.loaders.Comments.load(comment.parentCommentId) : null,
    comment.postId ? context.loaders.Posts.load(comment.postId) : null,
  ]);
  if (!author) {
    throw new Error(`Comment ${comment._id} has no author`);
  }
  const parentAuthor = (parentComment && isCommentNarratable(parentComment))
    ? await context.loaders.Users.load(parentComment.userId)
    : null;
  return {
    introduction: getCommentIntroduction(
      comment,
      getSpokenAuthorName(await getPubliclyVisibleUser(author, context), context),
      parentAuthor ? getSpokenAuthorName(await getPubliclyVisibleUser(parentAuthor, context), context) : null,
    ),
    postTitle: post?.title ?? "",
  };
}

function getScriptSelector({ revisionId, documentInfo }: NarrationScriptKey) {
  return {
    revisionId,
    preprocessorVersion: NARRATION_PREPROCESSOR_VERSION,
    introduction: documentInfo.introduction,
  };
}

export function isFinishedNarrationScript(narrationScript: DbNarrationScript): narrationScript is FinishedNarrationScript {
  return narrationScript.scriptUrl !== null;
}

async function claimScript(key: NarrationScriptKey): Promise<DbNarrationScript> {
  const narrationScriptId = await NarrationScripts.rawInsert({ ...getScriptSelector(key), scriptUrl: null }, { quiet: true });
  const claimedScript = await NarrationScripts.findOne({ _id: narrationScriptId });
  if (!claimedScript) {
    throw new Error(`Narration script ${narrationScriptId} is missing after being created`);
  }
  return claimedScript;
}

/** The last script that was made for the document that a revision is of, if there's one */
async function getPreviousNarration(revisionId: string, context: ResolverContext): Promise<PreviousNarration|null> {
  const previousScript = await context.repos.narrationScripts.getLatestFinishedScriptOfDocument(revisionId, NARRATION_PREPROCESSOR_VERSION);
  if (!previousScript?.scriptUrl) {
    return null;
  }
  const [previousRevision, segments, script] = await Promise.all([
    context.loaders.Revisions.load(previousScript.revisionId),
    NarrationSegments.find({ narrationScriptId: previousScript._id }, { sort: { segmentIndex: 1 } }).fetch(),
    fetchNarrationScript(previousScript.scriptUrl),
  ]);
  if (!previousRevision?.html) {
    throw new Error(`Revision ${previousScript.revisionId} has no html`);
  }
  return { html: previousRevision.html, script, segments };
}

async function buildAndStoreScript(
  claimedScript: DbNarrationScript,
  { revisionId, documentInfo, context }: NarrationScriptKey,
): Promise<FinishedNarrationScript|null> {
  const revision = await context.Revisions.findOne({ _id: revisionId });
  if (!revision?.html) {
    throw new Error(`Revision ${revisionId} has no html`);
  }
  const { script, segments } = await buildNarrationScript(
    revision.html,
    documentInfo,
    await getPreviousNarration(revisionId, context),
  );
  const scriptUrl = await storeNarrationFile(
    `narration/${revisionId}/script-v${NARRATION_PREPROCESSOR_VERSION}.json`,
    JSON.stringify(script),
    "application/json",
  );
  await NarrationSegments.rawInsertMany(segments.map((segment, segmentIndex) => ({
    narrationScriptId: claimedScript._id,
    segmentIndex,
    ...segment,
  })));

  // Setting the URL is what finishes the script, and it's done last, so that
  // a finished script always has all of its segments.
  const stillClaimed = await NarrationScripts.rawUpdateOne({ _id: claimedScript._id, scriptUrl: null }, { $set: { scriptUrl } });
  if (!stillClaimed) {
    await NarrationSegments.rawRemove({ narrationScriptId: claimedScript._id });
    return null;
  }
  return { ...claimedScript, scriptUrl };
}

async function abandonScript(narrationScript: DbNarrationScript) {
  await NarrationScripts.rawRemove({ _id: narrationScript._id, scriptUrl: null });
  const finishedInTheMeantime = await NarrationScripts.findOne({ _id: narrationScript._id });
  if (!finishedInTheMeantime) {
    await NarrationSegments.rawRemove({ narrationScriptId: narrationScript._id });
  }
}

const scriptGeneration: ClaimedGeneration<NarrationScriptKey, DbNarrationScript, FinishedNarrationScript> = {
  findEntry: key => NarrationScripts.findOne(getScriptSelector(key)),
  isFinished: isFinishedNarrationScript,
  claimEntry: claimScript,
  finishEntry: buildAndStoreScript,
  abandonEntry: abandonScript,
  abandonedAfterMs: SCRIPT_ABANDONED_AFTER_MS,
};

/**
 * Gets the narration script for the current revision of a post, creating it
 * (and the records of the segments it divides into) if there isn't one. A
 * script is for one revision and one introduction, so a post gets a new one
 * when its text changes, and also when its title or byline does.
 */
export async function getOrCreatePostNarrationScript(post: DbPost, context: ResolverContext): Promise<FinishedNarrationScript> {
  const revisionId = post.contents_latest;
  if (!revisionId) {
    throw new Error(`Post ${post._id} has no contents to narrate`);
  }
  return await getOrGenerate(scriptGeneration, { revisionId, documentInfo: await getPostDocumentInfo(post, context), context });
}

/** The same, for a comment. A comment's script begins by saying whose comment it is. */
export async function getOrCreateCommentNarrationScript(comment: DbComment, context: ResolverContext): Promise<FinishedNarrationScript> {
  const revisionId = comment.contents_latest;
  if (!revisionId || !isCommentNarratable(comment)) {
    throw new Error(`Comment ${comment._id} can't be narrated`);
  }
  return await getOrGenerate(scriptGeneration, { revisionId, documentInfo: await getCommentDocumentInfo(comment, context), context });
}

/** What a script is of: a post, or a comment */
export type NarratedDocument =
  | { collectionName: "Posts", post: DbPost }
  | { collectionName: "Comments", comment: DbComment };

export async function getNarratedDocument(narrationScript: DbNarrationScript, context: ResolverContext): Promise<NarratedDocument> {
  const revision = await context.loaders.Revisions.load(narrationScript.revisionId);
  const documentId = revision?.documentId;
  const post = (documentId && revision.collectionName === "Posts") ? await context.loaders.Posts.load(documentId) : null;
  const comment = (documentId && revision.collectionName === "Comments") ? await context.loaders.Comments.load(documentId) : null;
  if (post) {
    return { collectionName: "Posts", post };
  }
  if (comment) {
    return { collectionName: "Comments", comment };
  }
  throw new Error(`The post or comment that narration script ${narrationScript._id} is of wasn't found`);
}

/**
 * The voice to read a post or a comment in, for a listener who asked to hear
 * things in their authors' voices. A user's voice says who they are as surely
 * as their name does, so if the page doesn't show who the author is, this is
 * the default voice instead.
 */
export async function getAuthorVoiceId(narrated: NarratedDocument, context: ResolverContext): Promise<string> {
  const document = narrated.collectionName === "Posts" ? narrated.post : narrated.comment;
  const shownAuthor = await getShownAuthor(document, context);
  return shownAuthor ? await getUserNarrationVoiceId(shownAuthor) : getDefaultListenerVoiceId();
}

function getSegmentAudioSelector({ segment, settings }: SegmentAudioKey) {
  return { narrationSegmentId: segment._id, ...settings };
}

export function isFinishedNarrationSegmentAudio(audio: DbNarrationSegmentAudio): audio is FinishedNarrationSegmentAudio {
  return audio.audioUrl !== null && audio.timingsUrl !== null && audio.durationMs !== null;
}

async function claimSegmentAudio(key: SegmentAudioKey): Promise<DbNarrationSegmentAudio> {
  const audioId = await NarrationSegmentAudios.rawInsert({
    ...getSegmentAudioSelector(key),
    userId: key.currentUser?._id ?? null,
    audioUrl: null,
    timingsUrl: null,
    durationMs: null,
    billedCharacters: null,
    elevenLabsRequestId: null,
  }, { quiet: true });
  const claimedAudio = await NarrationSegmentAudios.findOne({ _id: audioId });
  if (!claimedAudio) {
    throw new Error(`Narration segment audio ${audioId} is missing after being created`);
  }
  return claimedAudio;
}

type SegmentAudioResults = Pick<
  FinishedNarrationSegmentAudio,
  "audioUrl"|"timingsUrl"|"durationMs"|"billedCharacters"|"elevenLabsRequestId"
>;

function storeSegmentTimings({ segment, narrationScript }: SegmentAudioKey, timings: NarrationSegmentTimings): Promise<string> {
  return storeNarrationFile(
    `narration/${narrationScript.revisionId}/segment-${segment.segmentIndex}-timings.json`,
    JSON.stringify(timings),
    "application/json",
  );
}

/**
 * The audio of a segment that says the same thing in another script of the
 * same document, if there's one: one that was made before the document was
 * edited somewhere else. The audio file is shared, but the segment gets
 * timings of its own, because they refer to blocks by where they are in the
 * script.
 */
async function reuseSegmentAudio(key: SegmentAudioKey, { blocks }: NarrationScript): Promise<SegmentAudioResults|null> {
  const { segment, narrationScript, settings, context } = key;
  const segmentBlocks = blocks.slice(segment.startBlockIndex, segment.endBlockIndex);
  const candidates = await context.repos.narrationScripts.getReusableSegmentAudioCandidates(segment, narrationScript, settings);
  const candidateScripts = await Promise.all(candidates.map(candidate => fetchNarrationScript(candidate.scriptUrl)));
  const reused = candidates.find(({ startBlockIndex, endBlockIndex }, i) =>
    haveSameSpeech(candidateScripts[i].blocks.slice(startBlockIndex, endBlockIndex), segmentBlocks)
  );
  if (!reused) {
    return null;
  }
  const timings = await fetchNarrationTimings(reused.timingsUrl);
  const blockIndexShift = segment.startBlockIndex - reused.startBlockIndex;
  const timingsUrl = await storeSegmentTimings(key, {
    blocks: timings.blocks.map(block => ({ ...block, blockIndex: block.blockIndex + blockIndexShift })),
  });
  return {
    audioUrl: reused.audioUrl,
    timingsUrl,
    durationMs: reused.durationMs,
    billedCharacters: 0,
    elevenLabsRequestId: reused.elevenLabsRequestId,
  };
}

async function synthesizeSegmentAudio(key: SegmentAudioKey, { blocks }: NarrationScript): Promise<SegmentAudioResults> {
  const { segment, narrationScript, settings } = key;
  const segmentBlocks = blocks.slice(segment.startBlockIndex, segment.endBlockIndex);
  const segmentText = getNarrationSegmentText(segmentBlocks);

  const speech = await synthesizeSpeechWithTimestamps({
    text: segmentText,
    previousText: getNarrationSegmentText(blocks.slice(0, segment.startBlockIndex)).slice(-CONTEXT_CHARACTERS) || null,
    nextText: getNarrationSegmentText(blocks.slice(segment.endBlockIndex)).slice(0, CONTEXT_CHARACTERS) || null,
    settings,
  });
  const { timings, durationMs } = buildSegmentTimings(segmentBlocks, segment.startBlockIndex, segmentText, speech.alignment);

  const [audioUrl, timingsUrl] = await Promise.all([
    storeNarrationFile(
      `narration/${narrationScript.revisionId}/segment-${segment.segmentIndex}.mp3`,
      speech.audio,
      NARRATION_AUDIO_CONTENT_TYPE,
    ),
    storeSegmentTimings(key, timings),
  ]);

  return {
    audioUrl,
    timingsUrl,
    durationMs,
    billedCharacters: speech.billedCharacters,
    elevenLabsRequestId: speech.requestId,
  };
}

async function makeAndStoreSegmentAudio(
  claimedAudio: DbNarrationSegmentAudio,
  key: SegmentAudioKey,
): Promise<FinishedNarrationSegmentAudio|null> {
  const script = await fetchNarrationScript(key.narrationScript.scriptUrl);
  const results = await reuseSegmentAudio(key, script) ?? await synthesizeSegmentAudio(key, script);
  const stillClaimed = await NarrationSegmentAudios.rawUpdateOne({ _id: claimedAudio._id, audioUrl: null }, { $set: results });
  return stillClaimed ? { ...claimedAudio, ...results } : null;
}

async function abandonSegmentAudio(audio: DbNarrationSegmentAudio) {
  await NarrationSegmentAudios.rawRemove({ _id: audio._id, audioUrl: null });
}

const segmentAudioGeneration: ClaimedGeneration<SegmentAudioKey, DbNarrationSegmentAudio, FinishedNarrationSegmentAudio> = {
  findEntry: key => NarrationSegmentAudios.findOne(getSegmentAudioSelector(key)),
  isFinished: isFinishedNarrationSegmentAudio,
  claimEntry: claimSegmentAudio,
  finishEntry: makeAndStoreSegmentAudio,
  abandonEntry: abandonSegmentAudio,
  abandonedAfterMs: SEGMENT_AUDIO_ABANDONED_AFTER_MS,
};

/**
 * Gets the audio for a segment as spoken with the given settings, generating
 * it if it hasn't been generated with those settings before, for this script
 * or for another of the same document's that has the same segment in it.
 */
export function getOrCreateNarrationSegmentAudio(
  segment: DbNarrationSegment,
  narrationScript: FinishedNarrationScript,
  settings: NarrationVoiceSettings,
  context: ResolverContext,
  currentUser: DbUser|null,
): Promise<FinishedNarrationSegmentAudio> {
  return getOrGenerate(segmentAudioGeneration, { segment, narrationScript, settings, context, currentUser });
}

function getRecordingAlignmentSelector({ recording, narrationScript }: RecordingAlignmentKey) {
  return { narrationRecordingId: recording._id, narrationScriptId: narrationScript._id };
}

export function isFinishedNarrationRecordingAlignment(
  alignment: DbNarrationRecordingAlignment,
): alignment is FinishedNarrationRecordingAlignment {
  return alignment.timingsUrl !== null;
}

async function claimRecordingAlignment(key: RecordingAlignmentKey): Promise<DbNarrationRecordingAlignment> {
  const alignmentId = await NarrationRecordingAlignments.rawInsert(
    { ...getRecordingAlignmentSelector(key), timingsUrl: null },
    { quiet: true },
  );
  const claimedAlignment = await NarrationRecordingAlignments.findOne({ _id: alignmentId });
  if (!claimedAlignment) {
    throw new Error(`Narration recording alignment ${alignmentId} is missing after being created`);
  }
  return claimedAlignment;
}

async function alignAndStoreRecordingTimings(
  claimedAlignment: DbNarrationRecordingAlignment,
  { recording, narrationScript }: RecordingAlignmentKey,
): Promise<FinishedNarrationRecordingAlignment|null> {
  const [{ blocks }, audioResponse] = await Promise.all([
    fetchNarrationScript(narrationScript.scriptUrl),
    fetchNarrationFile(recording.audioUrl),
  ]);
  const scriptText = getNarrationSegmentText(blocks);
  const recordingAlignment = await alignRecordingWithText({ audio: await audioResponse.arrayBuffer(), text: scriptText });
  const timings = buildRecordingTimings(blocks, scriptText, recordingAlignment);
  const timingsUrl = await storeNarrationFile(
    `narration/${narrationScript.revisionId}/recording-${recording._id}-timings.json`,
    JSON.stringify(timings),
    "application/json",
  );
  const stillClaimed = await NarrationRecordingAlignments.rawUpdateOne(
    { _id: claimedAlignment._id, timingsUrl: null },
    { $set: { timingsUrl } },
  );
  return stillClaimed ? { ...claimedAlignment, timingsUrl } : null;
}

async function abandonRecordingAlignment(alignment: DbNarrationRecordingAlignment) {
  await NarrationRecordingAlignments.rawRemove({ _id: alignment._id, timingsUrl: null });
}

const recordingAlignmentGeneration: ClaimedGeneration<
  RecordingAlignmentKey,
  DbNarrationRecordingAlignment,
  FinishedNarrationRecordingAlignment
> = {
  findEntry: key => NarrationRecordingAlignments.findOne(getRecordingAlignmentSelector(key)),
  isFinished: isFinishedNarrationRecordingAlignment,
  claimEntry: claimRecordingAlignment,
  finishEntry: alignAndStoreRecordingTimings,
  abandonEntry: abandonRecordingAlignment,
  abandonedAfterMs: RECORDING_ALIGNMENT_ABANDONED_AFTER_MS,
};

/**
 * Gets when each block of a script is said in a recording of someone reading
 * the post that the script is of, having the recording aligned with the
 * script's text if it hasn't been. The timings are in the form that a
 * segment's are, as if the whole script were one segment and the recording
 * its audio.
 */
export function getOrCreateNarrationRecordingAlignment(
  recording: DbNarrationRecording,
  narrationScript: FinishedNarrationScript,
): Promise<FinishedNarrationRecordingAlignment> {
  return getOrGenerate(recordingAlignmentGeneration, { recording, narrationScript });
}
