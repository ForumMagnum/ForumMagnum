import { del } from "@vercel/blob";
import NarrationRecordingAlignments from "@/server/collections/narrationRecordingAlignments/collection";
import NarrationRecordings from "@/server/collections/narrationRecordings/collection";
import Posts from "@/server/collections/posts/collection";
import { NARRATION_AUDIO_CONTENT_TYPE } from "./elevenLabs";
import { getMp3DurationMs } from "./mp3Duration";
import { storeNarrationFile } from "./narrationGeneration";

/** Buzzsprout refuses requests that don't say what's making them */
const IMPORT_USER_AGENT = "LessWrong-NarrationImporter/1.0 (+https://www.lesswrong.com)";

/** The recording of someone reading a post aloud, if it has one */
export function getPostNarrationRecording(postId: string, context: ResolverContext): Promise<DbNarrationRecording|null> {
  return context.NarrationRecordings.findOne({ postId });
}

/**
 * Copies a recording of someone reading a post, from wherever it's hosted,
 * into our own storage, and makes it the post's recording. Throws if there's
 * no such post, if it already has a recording (it can only have one), or if
 * what's at the URL isn't an MP3.
 */
export async function importNarrationRecording(postId: string, sourceUrl: string): Promise<DbNarrationRecording> {
  const [post, existingRecording] = await Promise.all([
    Posts.findOne({ _id: postId }, {}, { _id: 1 }),
    NarrationRecordings.findOne({ postId }),
  ]);
  if (!post) {
    throw new Error(`Post ${postId} doesn't exist`);
  }
  if (existingRecording) {
    throw new Error(`Post ${postId} already has a recording (${existingRecording._id})`);
  }
  const response = await fetch(sourceUrl, { headers: { "User-Agent": IMPORT_USER_AGENT } });
  if (!response.ok) {
    throw new Error(`Fetching recording ${sourceUrl} failed with status ${response.status}`);
  }
  const audio = Buffer.from(await response.arrayBuffer());
  const durationMs = getMp3DurationMs(audio);
  const audioUrl = await storeNarrationFile(`narration/recordings/${postId}.mp3`, audio, NARRATION_AUDIO_CONTENT_TYPE);

  const recordingId = await NarrationRecordings.rawInsert({ postId, audioUrl, durationMs, sourceUrl });
  const recording = await NarrationRecordings.findOne({ _id: recordingId });
  if (!recording) {
    throw new Error(`Narration recording ${recordingId} is missing after being created`);
  }
  return recording;
}

/**
 * Takes away a post's recording: its record, the alignments that were made
 * of it, and the files of both in our storage. Throws if the post has none.
 */
export async function removeNarrationRecording(postId: string): Promise<void> {
  const recording = await NarrationRecordings.findOne({ postId });
  if (!recording) {
    throw new Error(`Post ${postId} has no recording`);
  }
  const alignments = await NarrationRecordingAlignments.find({ narrationRecordingId: recording._id }).fetch();
  const timingsUrls = alignments.flatMap(alignment => alignment.timingsUrl ? [alignment.timingsUrl] : []);
  await NarrationRecordingAlignments.rawRemove({ narrationRecordingId: recording._id });
  await NarrationRecordings.rawRemove({ _id: recording._id });
  await del([recording.audioUrl, ...timingsUrls]);
}
