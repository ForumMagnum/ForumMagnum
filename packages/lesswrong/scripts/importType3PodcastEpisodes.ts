/* eslint-disable no-console */
import { XMLParser } from "fast-xml-parser";
import uniqBy from "lodash/uniqBy";
import { z } from "zod";
import NarrationEpisodes from "@/server/collections/narrationEpisodes/collection";
import Posts from "@/server/collections/posts/collection";
import { getOrCreateNarrationEpisode, isPostAllowedNarrationEpisode } from "@/server/narration/narrationEpisodes";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";

/**
 * Type III Audio published two podcast feeds of its narrations of our posts,
 * which our own feeds (/podcast/30-karma and /podcast/curated) take the place
 * of: Type III Audio redirects its feeds' addresses to ours. A podcast app
 * knows an episode by the ID that the feed gives it, and takes an episode
 * with an ID that it hasn't seen for a new one. So for the posts that are in
 * Type III Audio's feeds, our feeds have to give the IDs that theirs did, or
 * everyone who's subscribed gets every episode again.
 *
 * For each episode in Type III Audio's feeds, this makes our own episode of
 * its post, if the post has none yet, and records the ID that the episode had
 * there. Making an episode generates the whole of the post's narration, which
 * is what costs money here, and takes about a minute for every six minutes of
 * audio. It does the newest episodes first.
 *
 * It can be run again, and should be just before the redirect is switched on,
 * to pick up the episodes that Type III Audio has published in the meantime:
 * a post that has an episode already only has the ID recorded. It has nothing
 * to read once the redirect is on.
 *
 * What it would do: npm run repl -- dev lw packages/lesswrong/scripts/importType3PodcastEpisodes.ts 'importType3PodcastEpisodes({ dryRun: true })'
 * Only the 20 newest episodes of each feed: npm run repl -- dev lw packages/lesswrong/scripts/importType3PodcastEpisodes.ts 'importType3PodcastEpisodes({ dryRun: false, maxEpisodesPerFeed: 20 })'
 */

const TYPE3_FEED_URLS = [
  "https://feeds.type3.audio/lesswrong--30-karma.rss",
  "https://feeds.type3.audio/lesswrong--curated.rss",
];

const feedSchema = z.object({
  rss: z.object({
    channel: z.object({
      item: z.array(z.object({
        guid: z.string().min(1),
        link: z.string(),
      })),
    }),
  }),
});

const postIdInLinkPattern = /\/posts\/([A-Za-z0-9]{17})(?:\/|$)/;

interface Type3Episode {
  postId: string
  guid: string
}

interface ImportOptions {
  dryRun: boolean
  /** Leave out to take every episode that the feeds have */
  maxEpisodesPerFeed?: number
}

function getPostIdFromLink(link: string): string {
  const postId = postIdInLinkPattern.exec(link)?.[1];
  if (!postId) {
    throw new Error(`An episode's link isn't to a post: ${link}`);
  }
  return postId;
}

/** A feed's episodes, newest first, which is the order that the feed has them in */
async function fetchType3Episodes(feedUrl: string, maxEpisodes: number|undefined): Promise<Type3Episode[]> {
  const response = await fetch(feedUrl, { redirect: "error" });
  if (!response.ok) {
    throw new Error(`Fetching ${feedUrl} failed with status ${response.status}`);
  }
  const feed = feedSchema.parse(new XMLParser({ parseTagValue: false }).parse(await response.text()));
  return feed.rss.channel.item
    .slice(0, maxEpisodes)
    .map(({ guid, link }) => ({ postId: getPostIdFromLink(link), guid }));
}

function assertOneGuidPerPost(episodes: Type3Episode[]) {
  const guidsByPostId = new Map(episodes.map(episode => [episode.postId, episode.guid]));
  const conflictingEpisode = episodes.find(episode => guidsByPostId.get(episode.postId) !== episode.guid);
  if (conflictingEpisode) {
    throw new Error(`Type III Audio's feeds give post ${conflictingEpisode.postId} more than one episode ID`);
  }
}

export async function importType3PodcastEpisodes({ dryRun, maxEpisodesPerFeed }: ImportOptions) {
  const context = createAnonymousContext({ forumType: "LessWrong" });
  const episodesByFeed = await Promise.all(TYPE3_FEED_URLS.map(feedUrl => fetchType3Episodes(feedUrl, maxEpisodesPerFeed)));
  const feedEpisodes = episodesByFeed.flat();
  assertOneGuidPerPost(feedEpisodes);
  const type3Episodes = uniqBy(feedEpisodes, episode => episode.postId);

  const existingEpisodes = await NarrationEpisodes.find({ postId: { $in: type3Episodes.map(episode => episode.postId) } }).fetch();
  const postIdsWithEpisodes = new Set(existingEpisodes.map(episode => episode.postId));
  console.log(`${type3Episodes.length} posts have episodes in Type III Audio's feeds; ${postIdsWithEpisodes.size} of them have an episode of ours`);

  const failedPostIds: string[] = [];
  for (const { postId, guid } of type3Episodes) {
    const post = await Posts.findOne({ _id: postId });
    if (!post || !(await isPostAllowedNarrationEpisode(post, context))) {
      console.log(`Skipping ${postId}, which isn't a post that can have an episode`);
      continue;
    }
    if (dryRun) {
      console.log(`Would ${postIdsWithEpisodes.has(postId) ? "record the ID of" : "make"} the episode of ${postId} (${post.title})`);
      continue;
    }
    try {
      const episode = await getOrCreateNarrationEpisode(post, context);
      await NarrationEpisodes.rawUpdateOne({ _id: episode._id }, { $set: { type3EpisodeGuid: guid } });
      console.log(`${postId} (${post.title}): ${Math.round(episode.durationMs / 1000)}s`);
    } catch (error) {
      console.error(`Making the episode of ${postId} failed:`, error);
      failedPostIds.push(postId);
    }
  }
  if (failedPostIds.length > 0) {
    throw new Error(`Episodes weren't made for ${failedPostIds.length} posts (run this again to retry them): ${failedPostIds.join(", ")}`);
  }
}
