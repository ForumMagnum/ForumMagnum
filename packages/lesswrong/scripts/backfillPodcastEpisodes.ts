/* eslint-disable no-console */
import sumBy from "lodash/sumBy";
import { podcastFeeds, type PodcastFeed } from "@/lib/narration/podcastFeeds";
import NarrationSegmentAudios from "@/server/collections/narrationSegmentAudios/collection";
import NarrationSegments from "@/server/collections/narrationSegments/collection";
import Posts from "@/server/collections/posts/collection";
import {
  getEpisodeVoiceSettings,
  getOrCreateNarrationEpisode,
  isPostAllowedNarrationEpisode,
} from "@/server/narration/narrationEpisodes";
import {
  getOrCreatePostNarrationScript,
  isFinishedNarrationSegmentAudio,
  type FinishedNarrationScript,
} from "@/server/narration/narrationGeneration";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";

/**
 * A post gets its podcast episode when it joins a podcast feed (see
 * generateMissingNarrationEpisodes), so the posts that joined before the
 * feeds were ours have none. This makes the episodes that a feed's posts are
 * missing, starting with the post that joined the feed latest and working
 * back. Making an episode generates the whole of the post's narration, which
 * is what costs money here, and takes about a minute for every twenty-five
 * minutes of audio.
 *
 * A run has to be told where to stop, in one or both of two ways:
 *  - `withinNewest`: only the posts among that many of the feed's newest get
 *    episodes. With 250, this fills in a feed as far back as the feed that
 *    it takes the place of went.
 *  - `maxCredits`: the run stops before an episode that could take what
 *    narration has cost at ElevenLabs since the run began over that many
 *    credits. This is for taking a feed further back with what's left of a
 *    month's credits, shortly before they're renewed. (Our API key isn't
 *    allowed to read how many are left, so that has to be read off
 *    ElevenLabs's site.) What's generated meanwhile for people who are
 *    listening on the site is counted too, since it comes out of the same
 *    credits. What an episode will cost isn't known until it's made, so
 *    it's taken to be a credit for each character of the script that has no
 *    audio yet, which is the most that any model costs, and about twice what
 *    the default one does.
 *
 * It can be run again: a post that has its episode is passed over, and one
 * whose episode was partly generated goes on from where it stopped.
 *
 * What it would do: npm run repl -- dev lw packages/lesswrong/scripts/backfillPodcastEpisodes.ts 'backfillPodcastEpisodes({ feedSlug: "curated-and-popular", withinNewest: 250, dryRun: true })'
 * The newest 250 of a feed: npm run repl -- dev lw packages/lesswrong/scripts/backfillPodcastEpisodes.ts 'backfillPodcastEpisodes({ feedSlug: "curated-and-popular", withinNewest: 250, dryRun: false })'
 * Further back, for 2 million credits: npm run repl -- dev lw packages/lesswrong/scripts/backfillPodcastEpisodes.ts 'backfillPodcastEpisodes({ feedSlug: "curated-and-popular", maxCredits: 2_000_000, dryRun: false })'
 */

interface BackfillOptions {
  /** Which feed's posts to make episodes of (the last part of the feed's URL) */
  feedSlug: string
  withinNewest?: number
  maxCredits?: number
  dryRun: boolean
}

function getPodcastFeed(feedSlug: string): PodcastFeed {
  const podcastFeed = podcastFeeds.find(feed => feed.slug === feedSlug);
  if (!podcastFeed) {
    throw new Error(`No podcast feed found with: slug=${feedSlug}`);
  }
  return podcastFeed;
}

/**
 * How many of a feed's newest posts a run covers: the fewer of what the run
 * was told and what the feed lists. Null if neither limits it, which makes it
 * all of the feed's posts, however old.
 */
function getBackfillDepth(podcastFeed: PodcastFeed, withinNewest: number|undefined): number|null {
  const limits = [withinNewest, podcastFeed.maxEpisodes].flatMap(limit => (limit === undefined || limit === null) ? [] : [limit]);
  return limits.length > 0 ? Math.min(...limits) : null;
}

/** What narration has cost at ElevenLabs since a time, in credits: all the audio that was generated, for whatever reason */
async function getCreditsSpentSince(since: Date): Promise<number> {
  const audios = await NarrationSegmentAudios.find({ createdAt: { $gte: since } }).fetch();
  return sumBy(audios.filter(isFinishedNarrationSegmentAudio), (audio) => {
    if (audio.billedCharacters === null) {
      throw new Error(`ElevenLabs didn't say what it charged for segment audio ${audio._id}, so the run can't tell what it has spent`);
    }
    return audio.billedCharacters;
  });
}

/** How many characters of a script have no audio yet in the voice that episodes are read in, which is what making its episode has left to generate */
async function getCharactersWithoutEpisodeAudio(narrationScript: FinishedNarrationScript): Promise<number> {
  const segments = await NarrationSegments.find({ narrationScriptId: narrationScript._id }).fetch();
  const audios = await NarrationSegmentAudios.find({
    narrationSegmentId: { $in: segments.map(segment => segment._id) },
    ...getEpisodeVoiceSettings(),
  }).fetch();
  const segmentIdsWithAudio = new Set(audios.filter(isFinishedNarrationSegmentAudio).map(audio => audio.narrationSegmentId));
  return sumBy(segments.filter(segment => !segmentIdsWithAudio.has(segment._id)), segment => segment.characterCount);
}

/** How many credits a run that may spend `maxCredits` has left. Null for a run that has no limit. */
async function getCreditsLeft(maxCredits: number|undefined, runStartedAt: Date): Promise<number|null> {
  return maxCredits === undefined ? null : maxCredits - await getCreditsSpentSince(runStartedAt);
}

export async function backfillPodcastEpisodes({ feedSlug, withinNewest, maxCredits, dryRun }: BackfillOptions) {
  const runStartedAt = new Date();
  const podcastFeed = getPodcastFeed(feedSlug);
  const backfillDepth = getBackfillDepth(podcastFeed, withinNewest);
  if (backfillDepth === null && maxCredits === undefined) {
    throw new Error("Give withinNewest or maxCredits, so that the run has somewhere to stop");
  }
  const context = createAnonymousContext({ forumType: "LessWrong" });
  const postIds = await context.repos.narrationEpisodes.getFeedPostIdsWithoutEpisodes(podcastFeed, backfillDepth);
  console.log(`${postIds.length} of the feed's ${backfillDepth === null ? "" : `newest ${backfillDepth} `}posts have no episode`);

  const failedPostIds: string[] = [];
  for (const postId of postIds) {
    const post = await Posts.findOne({ _id: postId });
    if (!post || !(await isPostAllowedNarrationEpisode(post, context))) {
      console.log(`Skipping ${postId}, which isn't a post that can have an episode`);
      continue;
    }
    if (dryRun) {
      console.log(`Would make the episode of ${postId} (${post.title})`);
      continue;
    }
    const creditsLeft = await getCreditsLeft(maxCredits, runStartedAt);
    try {
      const narrationScript = await getOrCreatePostNarrationScript(post, context);
      if (creditsLeft !== null && (await getCharactersWithoutEpisodeAudio(narrationScript)) > creditsLeft) {
        console.log(`Stopping before ${postId} (${post.title}), which could cost more than the ${creditsLeft} credits that are left`);
        break;
      }
      const episode = await getOrCreateNarrationEpisode(post, context, null);
      if (!episode) {
        throw new Error("The episode wasn't finished, though it had no deadline");
      }
      console.log(`${postId} (${post.title}): ${Math.round(episode.durationMs / 1000)}s`);
    } catch (error) {
      console.error(`Making the episode of ${postId} failed:`, error);
      failedPostIds.push(postId);
    }
  }

  if (!dryRun) {
    console.log(`Narration has cost ${await getCreditsSpentSince(runStartedAt)} credits since this began`);
  }
  if (failedPostIds.length > 0) {
    throw new Error(`Episodes weren't made for ${failedPostIds.length} posts (run this again to retry them): ${failedPostIds.join(", ")}`);
  }
}
