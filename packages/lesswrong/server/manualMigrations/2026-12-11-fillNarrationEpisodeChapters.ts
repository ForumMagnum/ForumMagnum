/* eslint-disable no-console */
import sumBy from "lodash/sumBy";
import { executePromiseQueue } from "@/lib/utils/asyncUtils";
import NarrationEpisodeChapters from "../collections/narrationEpisodeChapters/collection";
import NarrationEpisodes from "../collections/narrationEpisodes/collection";
import NarrationScripts from "../collections/narrationScripts/collection";
import NarrationSegmentAudios from "../collections/narrationSegmentAudios/collection";
import NarrationSegments from "../collections/narrationSegments/collection";
import {
  getEpisodeVoiceSettings,
  getScriptChapters,
  isFinishedNarrationEpisode,
  storeEpisodeChapters,
  type FinishedNarrationEpisode,
} from "../narration/narrationEpisodes";
import { isFinishedNarrationScript, isFinishedNarrationSegmentAudio } from "../narration/narrationGeneration";
import { registerMigration } from "./migrationUtils";

// A podcast episode has chapters: where in it each section of its post
// begins, which the podcast feeds give as an outline in its show notes. An
// episode gets them when it's made. This works them out for the episodes that
// were made before that, from the script and the audio that each was joined
// from, which are all kept. No audio is generated.
//
// It only does the episodes that have no chapters, so it can be run again. An
// episode of a post without headings has none either way, and is looked at
// again each time, which takes one query.
//
// npm run repl -- dev lw "packages/lesswrong/server/manualMigrations/2026-12-11-fillNarrationEpisodeChapters.ts"

const CONCURRENT_EPISODES = 8;
/**
 * How far the lengths of the audio that's found for an episode's segments may
 * add up from the episode's own length. They differ by a few hundredths of a
 * second for each segment. More than this means that it isn't the audio that
 * the episode was joined from.
 */
const DURATION_TOLERANCE_MS = 5000;

/** Works out an episode's chapters and stores them. Returns how many there are. */
async function fillEpisodeChapters(episode: FinishedNarrationEpisode): Promise<number> {
  const narrationScript = await NarrationScripts.findOne({ _id: episode.narrationScriptId });
  if (!narrationScript || !isFinishedNarrationScript(narrationScript)) {
    throw new Error("Its narration script doesn't exist");
  }
  const segments = await NarrationSegments.find({ narrationScriptId: narrationScript._id }).fetch();
  const audios = await NarrationSegmentAudios.find({
    narrationSegmentId: { $in: segments.map(segment => segment._id) },
    ...getEpisodeVoiceSettings(),
  }).fetch();
  const segmentAudios = audios.filter(isFinishedNarrationSegmentAudio);
  const audioDurationMs = sumBy(segmentAudios, audio => audio.durationMs);
  if (segmentAudios.length !== segments.length || Math.abs(audioDurationMs - episode.durationMs) > DURATION_TOLERANCE_MS) {
    throw new Error(`The audio that it was joined from wasn't found: ${segmentAudios.length} of ${segments.length} segments have audio in the voice that episodes are read in, ${audioDurationMs}ms long in all, and the episode is ${episode.durationMs}ms long`);
  }
  const chapters = await getScriptChapters(narrationScript, segmentAudios);
  await storeEpisodeChapters(episode, chapters);
  return chapters.length;
}

async function reportEpisodeOutcome(episode: FinishedNarrationEpisode): Promise<boolean> {
  try {
    console.log(`Episode of ${episode.postId}: ${await fillEpisodeChapters(episode)} chapters`);
    return true;
  } catch (error) {
    console.error(`Episode of ${episode.postId}: FAILED: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

export async function fillNarrationEpisodeChapters() {
  const [episodes, chapters] = await Promise.all([
    NarrationEpisodes.find({}).fetch(),
    NarrationEpisodeChapters.find({}, {}, { narrationEpisodeId: 1 }).fetch(),
  ]);
  const episodeIdsWithChapters = new Set(chapters.map(chapter => chapter.narrationEpisodeId));
  const episodesToFill = episodes.filter(isFinishedNarrationEpisode).filter(episode => !episodeIdsWithChapters.has(episode._id));
  console.log(`${episodesToFill.length} of ${episodes.length} episodes have no chapters`);

  const succeeded = await executePromiseQueue(episodesToFill.map(episode => () => reportEpisodeOutcome(episode)), CONCURRENT_EPISODES);
  const failureCount = succeeded.filter(success => !success).length;
  if (failureCount > 0) {
    throw new Error(`${failureCount} of ${episodesToFill.length} episodes couldn't be given chapters; see above for which`);
  }
}

export default registerMigration({
  name: "fillNarrationEpisodeChapters",
  dateWritten: "2026-12-11",
  idempotent: true,
  action: fillNarrationEpisodeChapters,
});
