import { siteUrlSetting } from "@/lib/instanceSettings";
import { combineUrls } from "@/lib/vulcan-lib/utils";

export interface PodcastFeed {
  /** The last part of the feed's URL */
  slug: string
  title: string
  description: string
  /** The feed's cover art, as a path on this site. It's a file in /public. */
  coverArtPath: string
  /**
   * For a feed that posts join by reaching some amount of karma: the field of
   * a post that says when it reached it. Null for a feed that karma doesn't
   * put posts in. (A post that took too long to get there doesn't join; see
   * NarrationEpisodesRepo for what decides which posts are in a feed, and
   * since when.)
   */
  karmaDateField: "scoreExceeded30Date"|"scoreExceeded125Date"|null
  /** Whether a post joins the feed when it's curated */
  includesCurated: boolean
  /** How many episodes the feed has at most, which are its latest. Null for a feed that has every episode of its posts that there is. */
  maxEpisodes: number|null
  /** Whose IDs for episodes the feed keeps: the publisher of the feed that it takes the place of (see NarrationEpisodeLegacyGuids) */
  legacyGuidSource: DbNarrationEpisodeLegacyGuid["source"]
  /** The show's ID, which is the feed's podcast:guid */
  showGuid: string
}

/**
 * The podcast feeds. Each takes the place of a feed that Type III Audio
 * published for us, and has that feed's title and cover art. Two were Type III
 * Audio's own (feeds.type3.audio/lesswrong--30-karma.rss and
 * lesswrong--curated.rss), and the third is the one that the podcast
 * directories list, which it published through Buzzsprout
 * (rss.buzzsprout.com/2037297.rss).
 *
 * A show keeps its ID when its feed moves. The ID is made from the address
 * that the feed had when the show was first given one: a UUIDv5 of the address
 * without its scheme, in the namespace ead4c236-bf58-58c6-a2c6-a6b28d128cb6.
 * Buzzsprout's feed gave the ID below, which is made from an address that it
 * had earlier (feeds.buzzsprout.com/2037297.rss). Type III Audio's feeds gave
 * none, and the IDs below are made from their addresses, which is what an app
 * makes for itself when a feed gives none.
 */
export const podcastFeeds: PodcastFeed[] = [
  {
    slug: "30-karma",
    title: "LessWrong (30+ Karma)",
    description: "Audio narrations of LessWrong posts that have reached 30 karma.",
    coverArtPath: "/podcast-cover-art/30-karma.jpg",
    karmaDateField: "scoreExceeded30Date",
    includesCurated: false,
    // As many as the feed that Type III Audio published had. Posts join this
    // feed several times a day, so it can't go on listing them all.
    maxEpisodes: 250,
    legacyGuidSource: "type3",
    showGuid: "6778bb22-2e64-5ff2-ab27-e8a94b557717",
  },
  {
    slug: "curated",
    title: "LessWrong Curated",
    description: "Audio narrations of LessWrong's curated posts.",
    coverArtPath: "/podcast-cover-art/curated.jpg",
    karmaDateField: null,
    includesCurated: true,
    maxEpisodes: null,
    legacyGuidSource: "type3",
    showGuid: "ce289287-7223-5c00-818d-48689a5ef090",
  },
  {
    slug: "curated-and-popular",
    title: "LessWrong (Curated & Popular)",
    description: "Audio narrations of LessWrong posts. Includes all curated posts and all posts with 125+ karma. If you'd like more, subscribe to the “LessWrong (30+ Karma)” feed.",
    coverArtPath: "/podcast-cover-art/curated-and-popular.jpg",
    karmaDateField: "scoreExceeded125Date",
    includesCurated: true,
    maxEpisodes: null,
    legacyGuidSource: "buzzsprout",
    showGuid: "1e944507-5ff3-5f87-aaa2-a1e8c9522ef1",
  },
];

/**
 * A podcast feed's address (see app/podcast/[feedSlug]/route.ts). Both sites
 * serve the feeds, and this is the address on LessWrong, which is the one
 * that a feed gives as its own.
 */
export function getPodcastFeedUrl(podcastFeed: PodcastFeed): string {
  return combineUrls(siteUrlSetting.get("LessWrong"), `/podcast/${podcastFeed.slug}`);
}
