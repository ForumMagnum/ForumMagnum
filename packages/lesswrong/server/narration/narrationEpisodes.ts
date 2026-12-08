import { captureException } from "@/lib/sentryWrapper";
import { isPostAllowedGeneratedAudio } from "@/lib/collections/posts/helpers";
import { PostsViews } from "@/lib/collections/posts/views";
import { DEFAULT_NARRATION_MODEL_ID, narrationVoiceTuning, type NarrationVoiceSettings } from "@/lib/narration/narrationTypes";
import { asyncFilter, asyncMapSequential } from "@/lib/utils/asyncUtils";
import { mergeWithDefaultViewSelector } from "@/lib/utils/viewUtils";
import NarrationEpisodes from "@/server/collections/narrationEpisodes/collection";
import NarrationSegments from "@/server/collections/narrationSegments/collection";
import Posts from "@/server/collections/posts/collection";
import { postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { NARRATION_AUDIO_CONTENT_TYPE } from "./elevenLabs";
import { getOrGenerate, type ClaimedGeneration } from "./generationClaims";
import { concatenateMp3s } from "./mp3Frames";
import {
  fetchNarrationFile,
  getOrCreateNarrationSegmentAudio,
  getOrCreatePostNarrationScript,
  storeNarrationFile,
  type FinishedNarrationSegmentAudio,
} from "./narrationGeneration";
import { getDefaultListenerVoiceId } from "./narrationVoices";

/**
 * A post gets a podcast episode when it joins a podcast feed. The cron job
 * that makes episodes only looks this far back for posts that have joined
 * one, which is how long it keeps trying for a post whose episode fails to
 * be made. (The posts that were in Type III Audio's feeds get their episodes
 * from scripts/importType3PodcastEpisodes.ts.)
 */
const EPISODE_GENERATION_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
/**
 * A cron run doesn't start another episode once it has gone on for this long.
 * It's less than the time between runs, so that a run has usually finished by
 * the time the next one starts.
 */
const EPISODE_RUN_BUDGET_MS = 8 * 60 * 1000;
/** Longer than the maxDuration of the cron job's route, so a claim this old means that the run that made it died */
const EPISODE_ABANDONED_AFTER_MS = 15 * 60 * 1000;
/** A post with less text than this (a link with no commentary, say) isn't worth an episode */
const EPISODE_MIN_WORD_COUNT = 50;

export interface PodcastFeed {
  /** The last part of the feed's URL */
  slug: string
  title: string
  description: string
  /** The feed's cover art, as a path on this site. It's a file in /public. */
  coverArtPath: string
  /**
   * The field of a post that says when it joined the feed. A post that has no
   * date there isn't in the feed.
   */
  postDateField: "scoreExceeded30Date"|"curatedDate"
}

/**
 * The podcast feeds, which take the place of the two that Type III Audio
 * published for us (feeds.type3.audio/lesswrong--30-karma.rss and
 * lesswrong--curated.rss), with the titles and the cover art that those had.
 */
export const podcastFeeds: PodcastFeed[] = [
  {
    slug: "30-karma",
    title: "LessWrong (30+ Karma)",
    description: "Audio narrations of LessWrong posts that have reached 30 karma.",
    coverArtPath: "/podcast-cover-art/30-karma.jpg",
    postDateField: "scoreExceeded30Date",
  },
  {
    slug: "curated",
    title: "LessWrong Curated",
    description: "Audio narrations of LessWrong's curated posts.",
    coverArtPath: "/podcast-cover-art/curated.jpg",
    postDateField: "curatedDate",
  },
];

/** Where a podcast feed is served, as a path on this site (see app/podcast/[feedSlug]/route.ts) */
export function getPodcastFeedPath(podcastFeed: PodcastFeed): string {
  return `/podcast/${podcastFeed.slug}`;
}

export interface FinishedNarrationEpisode extends DbNarrationEpisode {
  narrationScriptId: string
  audioUrl: string
  byteLength: number
  durationMs: number
}

export interface PodcastFeedEpisode {
  post: DbPost
  episode: FinishedNarrationEpisode
  /** When the post joined the feed, which is the date that the feed gives its episode */
  joinedFeedAt: Date
}

interface NarrationEpisodeKey {
  post: DbPost
  context: ResolverContext
}

/** What episodes are read in: the voice and the model that someone listening on the site hears posts in if they haven't chosen otherwise, so that the two share audio */
function getEpisodeVoiceSettings(): NarrationVoiceSettings {
  return { voiceId: getDefaultListenerVoiceId(), modelId: DEFAULT_NARRATION_MODEL_ID, ...narrationVoiceTuning };
}

export function isFinishedNarrationEpisode(episode: DbNarrationEpisode): episode is FinishedNarrationEpisode {
  return episode.narrationScriptId !== null && episode.audioUrl !== null && episode.byteLength !== null && episode.durationMs !== null;
}

async function claimEpisode({ post }: NarrationEpisodeKey): Promise<DbNarrationEpisode> {
  const episodeId = await NarrationEpisodes.rawInsert({
    postId: post._id,
    narrationScriptId: null,
    audioUrl: null,
    byteLength: null,
    durationMs: null,
    type3EpisodeGuid: null,
  }, { quiet: true });
  const claimedEpisode = await NarrationEpisodes.findOne({ _id: episodeId });
  if (!claimedEpisode) {
    throw new Error(`Narration episode ${episodeId} is missing after being created`);
  }
  return claimedEpisode;
}

async function fetchSegmentAudioFile(segmentAudio: FinishedNarrationSegmentAudio): Promise<Buffer> {
  const response = await fetchNarrationFile(segmentAudio.audioUrl);
  return Buffer.from(await response.arrayBuffer());
}

async function generateAndStoreEpisode(
  claimedEpisode: DbNarrationEpisode,
  { post, context }: NarrationEpisodeKey,
): Promise<FinishedNarrationEpisode|null> {
  const narrationScript = await getOrCreatePostNarrationScript(post, context);
  const segments = await NarrationSegments.find({ narrationScriptId: narrationScript._id }, { sort: { segmentIndex: 1 } }).fetch();
  const voiceSettings = getEpisodeVoiceSettings();
  // One at a time, because our ElevenLabs key allows three requests at once,
  // and someone who starts listening to a post on the site needs two of them.
  const segmentAudios = await asyncMapSequential(
    segments,
    segment => getOrCreateNarrationSegmentAudio(segment, narrationScript, voiceSettings, null),
  );
  const { audio, durationMs } = concatenateMp3s(await Promise.all(segmentAudios.map(fetchSegmentAudioFile)));
  const audioUrl = await storeNarrationFile(`narration/episodes/${post._id}.mp3`, audio, NARRATION_AUDIO_CONTENT_TYPE);

  const results = { narrationScriptId: narrationScript._id, audioUrl, byteLength: audio.length, durationMs };
  const stillClaimed = await NarrationEpisodes.rawUpdateOne({ _id: claimedEpisode._id, audioUrl: null }, { $set: results });
  return stillClaimed ? { ...claimedEpisode, ...results } : null;
}

async function abandonEpisode(episode: DbNarrationEpisode) {
  await NarrationEpisodes.rawRemove({ _id: episode._id, audioUrl: null });
}

const episodeGeneration: ClaimedGeneration<NarrationEpisodeKey, DbNarrationEpisode, FinishedNarrationEpisode> = {
  findEntry: ({ post }) => NarrationEpisodes.findOne({ postId: post._id }),
  isFinished: isFinishedNarrationEpisode,
  claimEntry: claimEpisode,
  finishEntry: generateAndStoreEpisode,
  abandonEntry: abandonEpisode,
  abandonedAfterMs: EPISODE_ABANDONED_AFTER_MS,
};

/**
 * Gets a post's podcast episode, making it if the post has none: the whole of
 * the post's narration is generated, in the voice that posts are read in by
 * default, and joined into one file. An episode is made from the post as it
 * is at the time, and stays as it is when the post is edited afterwards.
 */
export function getOrCreateNarrationEpisode(post: DbPost, context: ResolverContext): Promise<FinishedNarrationEpisode> {
  return getOrGenerate(episodeGeneration, { post, context });
}

/**
 * Whether a post should have a podcast episode, if it's in a podcast feed:
 * it has to be one that's allowed generated audio (which is also what puts
 * the audio button on its page), and to have some text to read.
 */
export async function isPostAllowedNarrationEpisode(post: DbPost, context: ResolverContext): Promise<boolean> {
  const isPublic = await postIsPubliclyVisible(post, context);
  if (!isPublic || !post.contents_latest || !isPostAllowedGeneratedAudio(post, context.forumType)) {
    return false;
  }
  const latestRevision = await context.loaders.Revisions.load(post.contents_latest);
  return (latestRevision?.wordCount ?? 0) >= EPISODE_MIN_WORD_COUNT;
}

/** The posts that have lately joined a podcast feed and have no episode yet, starting with the one that was posted first */
async function findPostsAwaitingEpisodes(context: ResolverContext): Promise<DbPost[]> {
  const joinedAfter = new Date(Date.now() - EPISODE_GENERATION_WINDOW_MS);
  const selector = await mergeWithDefaultViewSelector(
    PostsViews,
    { $or: podcastFeeds.map(feed => ({ [feed.postDateField]: { $gt: joinedAfter } })) },
    context,
  );
  const posts = await Posts.find(selector, { sort: { postedAt: 1 } }).fetch();
  const episodes = await NarrationEpisodes.find({ postId: { $in: posts.map(post => post._id) } }).fetch();
  const postIdsWithEpisodes = new Set(episodes.filter(isFinishedNarrationEpisode).map(episode => episode.postId));
  const postsWithoutEpisodes = posts.filter(post => !postIdsWithEpisodes.has(post._id));
  return await asyncFilter(postsWithoutEpisodes, post => isPostAllowedNarrationEpisode(post, context));
}

/**
 * A podcast feed's episodes, newest first: those of the `limit` posts that
 * joined the feed last, leaving out the posts that have no episode and the
 * ones that not everyone can read.
 */
export async function getPodcastFeedEpisodes(podcastFeed: PodcastFeed, limit: number, context: ResolverContext): Promise<PodcastFeedEpisode[]> {
  const selector = await mergeWithDefaultViewSelector(PostsViews, { [podcastFeed.postDateField]: { $ne: null } }, context);
  const posts = await Posts.find(selector, { sort: { [podcastFeed.postDateField]: -1 }, limit }).fetch();
  const publicPosts = await asyncFilter(posts, post => postIsPubliclyVisible(post, context));
  const episodes = await NarrationEpisodes.find({ postId: { $in: publicPosts.map(post => post._id) } }).fetch();
  const finishedEpisodes = episodes.filter(isFinishedNarrationEpisode);
  return publicPosts.flatMap(post => {
    const episode = finishedEpisodes.find(finishedEpisode => finishedEpisode.postId === post._id);
    const joinedFeedAt = post[podcastFeed.postDateField];
    return (episode && joinedFeedAt) ? [{ post, episode, joinedFeedAt }] : [];
  });
}

/**
 * Makes the podcast episodes that are missing, one after another, for as long
 * as the run's budget lasts. An episode that fails to be made is left for the
 * next run to try again, and doesn't keep the ones after it from being made.
 */
export async function generateMissingNarrationEpisodes(): Promise<void> {
  const startedAt = Date.now();
  const context = createAnonymousContext({ forumType: "LessWrong" });
  for (const post of await findPostsAwaitingEpisodes(context)) {
    if (Date.now() - startedAt > EPISODE_RUN_BUDGET_MS) {
      return;
    }
    try {
      await getOrCreateNarrationEpisode(post, context);
    } catch (error) {
      captureException(error);
    }
  }
}
