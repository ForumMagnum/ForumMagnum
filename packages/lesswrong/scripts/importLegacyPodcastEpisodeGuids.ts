/* eslint-disable no-console */
import { XMLParser } from "fast-xml-parser";
import uniqBy from "lodash/uniqBy";
import { z } from "zod";
import { asyncForeachSequential } from "@/lib/utils/asyncUtils";
import NarrationEpisodeLegacyGuids from "@/server/collections/narrationEpisodeLegacyGuids/collection";

/**
 * Our podcast feeds (see podcastFeeds) take the place of feeds that Type III
 * Audio published for us, whose addresses are redirected to ours. A podcast
 * app knows an episode by the ID that the feed gives it, and takes an episode
 * with an ID that it hasn't seen for a new one. So for the posts that had
 * episodes in the old feeds, ours have to give the IDs that those did, or
 * everyone who's subscribed gets every episode again.
 *
 * This records the ID of every episode in the old feeds, by post, whether or
 * not we've made our own episode of the post yet (that's what
 * backfillPodcastEpisodes.ts is for). It makes no audio, and takes a couple
 * of minutes.
 *
 * It can be run again, and has to be just before a feed's redirect is
 * switched on, to pick up the episodes that were published there in the
 * meantime: a feed that redirects has nothing left to read, and this refuses
 * to follow it.
 *
 * What it would do: npm run repl -- dev lw packages/lesswrong/scripts/importLegacyPodcastEpisodeGuids.ts 'importLegacyPodcastEpisodeGuids({ dryRun: true })'
 */

interface LegacyFeed {
  source: DbNarrationEpisodeLegacyGuid["source"]
  url: string
}

interface LegacyEpisode {
  source: DbNarrationEpisodeLegacyGuid["source"]
  postId: string
  guid: string
}

const legacyFeeds: LegacyFeed[] = [
  { source: "type3", url: "https://feeds.type3.audio/lesswrong--30-karma.rss" },
  { source: "type3", url: "https://feeds.type3.audio/lesswrong--curated.rss" },
  { source: "buzzsprout", url: "https://rss.buzzsprout.com/2037297.rss" },
];

const feedItemSchema = z.object({
  guid: z.string().min(1),
  link: z.string().optional(),
  description: z.string(),
});

const feedSchema = z.object({
  rss: z.object({
    channel: z.object({
      item: z.array(feedItemSchema),
    }),
  }),
});

const postUrlPattern = /^https?:\/\/(?:www\.)?lesswrong\.com\/posts\/([A-Za-z0-9]{17})(?:[/?#]|$)/;
/** Type III Audio's descriptions of its episodes name the post in a link that's labelled "Source:" */
const sourceLinkPattern = /Source:<\/(?:b|strong)>\s*(?:<br\s*\/?>)?\s*<a href=["']([^"']+)["']/;

function getPostIdFromUrl(url: string): string|null {
  return postUrlPattern.exec(url)?.[1] ?? null;
}

/**
 * The post that an episode is of. Type III Audio's own feeds give each
 * episode a link to its post. Buzzsprout's gives none, and the post is the
 * one that the description names as its source. Null if it names none, which
 * is so for the recordings of people reading posts that the feed had before
 * the middle of 2024, and for a few episodes since.
 */
function getEpisodePostId({ link, description }: z.infer<typeof feedItemSchema>): string|null {
  if (link === undefined) {
    const sourceUrl = sourceLinkPattern.exec(description)?.[1];
    return sourceUrl ? getPostIdFromUrl(sourceUrl) : null;
  }
  const postId = getPostIdFromUrl(link);
  if (!postId) {
    throw new Error(`An episode's link isn't to a post: ${link}`);
  }
  return postId;
}

/**
 * A feed's episodes, with the post that each is of. A feed has its newest
 * episodes first, and where it has more than one of a post (Buzzsprout's has
 * a few posts twice), only the newest is kept.
 */
async function fetchLegacyEpisodes({ source, url }: LegacyFeed): Promise<LegacyEpisode[]> {
  const response = await fetch(url, { redirect: "error" });
  if (!response.ok) {
    throw new Error(`Fetching ${url} failed with status ${response.status}`);
  }
  const feed = feedSchema.parse(new XMLParser({ parseTagValue: false }).parse(await response.text()));
  const items = feed.rss.channel.item;
  const episodes = items.flatMap((item) => {
    const postId = getEpisodePostId(item);
    return postId ? [{ source, postId, guid: item.guid }] : [];
  });
  console.log(`${url}: ${items.length} episodes, ${items.length - episodes.length} of which don't say which post they're of`);
  return uniqBy(episodes, episode => episode.postId);
}

function getLegacyGuidKey({ source, postId }: LegacyEpisode): string {
  return `${source} ${postId}`;
}

/** Type III Audio's own feeds gave an episode the same ID in each of them, which is what lets one ID stand for them all */
function assertOneGuidPerPostAndSource(episodes: LegacyEpisode[]) {
  const guidsByKey = new Map(episodes.map(episode => [getLegacyGuidKey(episode), episode.guid]));
  const conflictingEpisode = episodes.find(episode => guidsByKey.get(getLegacyGuidKey(episode)) !== episode.guid);
  if (conflictingEpisode) {
    throw new Error(`The feeds from ${conflictingEpisode.source} give post ${conflictingEpisode.postId} more than one episode ID`);
  }
}

export async function importLegacyPodcastEpisodeGuids({ dryRun }: { dryRun: boolean }) {
  const episodesByFeed = await Promise.all(legacyFeeds.map(fetchLegacyEpisodes));
  const feedEpisodes = episodesByFeed.flat();
  assertOneGuidPerPostAndSource(feedEpisodes);
  const episodes = uniqBy(feedEpisodes, getLegacyGuidKey);

  if (dryRun) {
    console.log(`Would record the IDs of ${episodes.length} episodes`);
    return;
  }
  await asyncForeachSequential(episodes, async ({ source, postId, guid }) => {
    await NarrationEpisodeLegacyGuids.rawUpdateOne({ postId, source }, { $set: { guid } }, { upsert: true });
  });
  console.log(`Recorded the IDs of ${episodes.length} episodes`);
}
