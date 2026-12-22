/* eslint-disable no-console */
import NarrationEpisodes from "../collections/narrationEpisodes/collection";
import NarrationScripts from "../collections/narrationScripts/collection";
import { getScriptExcerpt, isFinishedNarrationEpisode, type FinishedNarrationEpisode } from "../narration/narrationEpisodes";
import { registerMigration } from "./migrationUtils";

// A podcast episode keeps the start of its post's text, which the podcast
// feeds quote in its show notes. The episodes that were made before that was
// kept have none, and their show notes go without the quote. This gives them
// theirs, from the revision that each one's audio is of.
//
// It can be run again, and should be once no code from before 2026-12-08 is
// making episodes any more (the deployment before, and anything that was
// started from a checkout of it).
//
// npm run repl -- dev lw "packages/lesswrong/server/manualMigrations/2026-12-08-fillNarrationEpisodeExcerpts.ts"

async function fillEpisodeExcerpt(episode: FinishedNarrationEpisode) {
  const narrationScript = await NarrationScripts.findOne({ _id: episode.narrationScriptId });
  if (!narrationScript) {
    throw new Error(`Episode ${episode._id} is of a narration script that doesn't exist`);
  }
  await NarrationEpisodes.rawUpdateOne({ _id: episode._id }, { $set: { excerpt: await getScriptExcerpt(narrationScript) } });
}

export async function fillNarrationEpisodeExcerpts() {
  const episodes = await NarrationEpisodes.find({ excerpt: null }).fetch();
  const finishedEpisodes = episodes.filter(isFinishedNarrationEpisode);
  for (const episode of finishedEpisodes) {
    await fillEpisodeExcerpt(episode);
  }
  console.log(`Gave ${finishedEpisodes.length} episodes their excerpts`);
}

export default registerMigration({
  name: "fillNarrationEpisodeExcerpts",
  dateWritten: "2026-12-08",
  idempotent: true,
  action: fillNarrationEpisodeExcerpts,
});
