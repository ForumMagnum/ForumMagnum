/* eslint-disable no-console */
import { executePromiseQueue } from "@/lib/utils/asyncUtils";
import type { NarrationScript, NarrationSegmentTimings } from "@/lib/narration/narrationTypes";
import NarrationRecordings from "../collections/narrationRecordings/collection";
import Posts from "../collections/posts/collection";
import { getOrCreateNarrationRecordingAlignment, getOrCreatePostNarrationScript } from "../narration/narrationGeneration";
import { importNarrationRecording } from "../narration/narrationRecordings";
import { createAdminContext } from "../vulcan-lib/createContexts";
import { registerMigration } from "./migrationUtils";
import recordingSources from "./resources/narrationRecordingSources.json";

// Recordings of people reading posts aloud have been hosted by other
// services: as podcast episodes on Buzzsprout, which a post's page embeds a
// player for (see PodcastEpisodes), and at Type III Audio, whose player plays
// them in place of its AI narration. This copies them into our own storage as
// NarrationRecordings, which the narration player plays, and then aligns each
// one with its post's narration script, so that the player can show what's
// being read and start from any paragraph.
//
// resources/narrationRecordingSources.json says where each post's recording
// is, and which body of recordings it belongs to (`source`), since whether
// we may copy them is a separate question for each:
//  - razAudiobook: the audiobook of Rationality: From AI to Zombies, from
//    Buzzsprout show 2036194 (one episode that's missing there is from MIRI's
//    own feed).
//  - curatedPodcast: the LessWrong Curated Podcast's recordings from June
//    2022 to June 2023, from Buzzsprout show 2037297.
//  - curatedPodcastHumanVoice: the episodes that the same show marks
//    "[HUMAN VOICE]", from October 2023 to April 2024.
//  - moreAudiblePodcast: the LessWrong MoreAudible Podcast, which is gone
//    from Buzzsprout; these are the copies that Type III Audio kept.
//  - scottAlexanderReadings: readings of Scott Alexander's essays from the
//    Slate Star Codex podcast, which Type III Audio hosts for LessWrong.
//  - other: three more that Type III Audio hosts, which are the author's own
//    audio rather than a narrator's.
// The list was made on 2026-12-01 from our PodcastEpisodes, the two shows'
// RSS feeds, and Type III Audio's lookup of what it has for a post's URL.
//
// Both steps are idempotent: a post that already has a recording is skipped,
// and a recording that's already aligned with its post's current script isn't
// aligned again. Aligning costs what ElevenLabs charges for speech to text
// by the hour of audio, and building the scripts calls the models that
// describe images and read out equations.
//
// What would be imported: npm run repl -- dev lw "packages/lesswrong/server/manualMigrations/2026-12-01-importNarrationRecordings.ts" 'importNarrationRecordings({dryRun: true})'
// Some of it: npm run repl -- dev lw "packages/lesswrong/server/manualMigrations/2026-12-01-importNarrationRecordings.ts" 'importNarrationRecordings({dryRun: false, sources: ["razAudiobook"]})'
// Aligning what's been imported: npm run repl -- dev lw "packages/lesswrong/server/manualMigrations/2026-12-01-importNarrationRecordings.ts" 'alignNarrationRecordings()'
// All of it, and aligning: npm run repl -- dev lw "packages/lesswrong/server/manualMigrations/2026-12-01-importNarrationRecordings.ts"

const CONCURRENT_IMPORTS = 4;
/** ElevenLabs allows our key three requests at a time, and people who are listening need some of them */
const CONCURRENT_ALIGNMENTS = 2;

interface RecordingSource {
  postId: string
  audioUrl: string
  source: string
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
 * Does one recording's part of a step and says how it went. Returns whether
 * it worked, rather than throwing, so that one recording that can't be
 * fetched doesn't stop the rest.
 */
async function reportOutcome(postId: string, work: Promise<string>): Promise<boolean> {
  try {
    console.log(`${postId}: ${await work}`);
    return true;
  } catch (error) {
    console.error(`${postId}: FAILED: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

function throwIfAnyFailed(succeeded: boolean[], whatFailed: string) {
  const failureCount = succeeded.filter(success => !success).length;
  if (failureCount > 0) {
    throw new Error(`${failureCount} of ${succeeded.length} recordings ${whatFailed}; see above for which`);
  }
}

function getListedRecordings(sources: string[]|undefined): RecordingSource[] {
  if (!sources) {
    return recordingSources;
  }
  const listedSources = new Set(recordingSources.map(recording => recording.source));
  const unknownSources = sources.filter(source => !listedSources.has(source));
  if (unknownSources.length > 0) {
    throw new Error(`No recordings are listed as being from ${unknownSources.join(", ")}`);
  }
  return recordingSources.filter(recording => sources.includes(recording.source));
}

async function importRecording({ postId, audioUrl }: RecordingSource): Promise<string> {
  const recording = await importNarrationRecording(postId, audioUrl);
  return `imported ${Math.round(recording.durationMs / 60_000)} minutes from ${audioUrl}`;
}

export async function importNarrationRecordings({ dryRun, sources }: { dryRun: boolean, sources?: string[] }) {
  const listedRecordings = getListedRecordings(sources);
  const existingRecordings = await NarrationRecordings.find(
    { postId: { $in: listedRecordings.map(recording => recording.postId) } },
    {},
    { postId: 1 },
  ).fetch();
  const postIdsWithRecordings = new Set(existingRecordings.map(recording => recording.postId));
  const recordingsToImport = listedRecordings.filter(recording => !postIdsWithRecordings.has(recording.postId));
  console.log(`${listedRecordings.length} recordings listed; ${postIdsWithRecordings.size} of their posts already have one; ${recordingsToImport.length} to import`);
  if (dryRun) {
    return;
  }
  const succeeded = await executePromiseQueue(
    recordingsToImport.map(recording => () => reportOutcome(recording.postId, importRecording(recording))),
    CONCURRENT_IMPORTS,
  );
  throwIfAnyFailed(succeeded, "couldn't be imported");
}

/**
 * Aligns a recording with its post's current script, building the script if
 * the post hasn't been narrated before. Says how much of the script was found
 * in the recording: very little means that the recording is of something
 * else, or of a version of the post that has since been rewritten.
 */
async function alignRecording(recording: DbNarrationRecording, context: ResolverContext): Promise<string> {
  const post = await Posts.findOne({ _id: recording.postId });
  if (!post) {
    throw new Error(`Its recording (${recording._id}) is of a post that doesn't exist`);
  }
  const narrationScript = await getOrCreatePostNarrationScript(post, context);
  const alignment = await getOrCreateNarrationRecordingAlignment(recording, narrationScript);
  const [script, timings] = await Promise.all([
    fetchJson<NarrationScript>(narrationScript.scriptUrl),
    fetchJson<NarrationSegmentTimings>(alignment.timingsUrl),
  ]);
  return `aligned; ${timings.blocks.length} of the script's ${script.blocks.length} blocks are in the recording`;
}

export async function alignNarrationRecordings() {
  const context = createAdminContext();
  const recordings = await NarrationRecordings.find({}).fetch();
  console.log(`${recordings.length} recordings to align with their posts' scripts`);
  const succeeded = await executePromiseQueue(
    recordings.map(recording => () => reportOutcome(recording.postId, alignRecording(recording, context))),
    CONCURRENT_ALIGNMENTS,
  );
  throwIfAnyFailed(succeeded, "couldn't be aligned");
}

export default registerMigration({
  name: "importNarrationRecordings",
  dateWritten: "2026-12-01",
  idempotent: true,
  action: async () => {
    await importNarrationRecordings({ dryRun: false });
    await alignNarrationRecordings();
  },
});
