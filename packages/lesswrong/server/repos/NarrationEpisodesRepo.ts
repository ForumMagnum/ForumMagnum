import NarrationEpisodes from "@/server/collections/narrationEpisodes/collection";
import type { PodcastFeed } from "@/server/narration/narrationEpisodes";
import AbstractRepo from "./AbstractRepo";
import { getViewablePostsSelector } from "./helpers";
import { recordPerfMetrics } from "./perfMetricWrapper";

export interface PodcastFeedEpisodeRow extends DbNarrationEpisode {
  /** When the episode's post joined the feed */
  joinedFeedAt: Date
  /** The ID that the episode had in the feed that this one takes the place of, if it had one there */
  legacyGuid: string|null
}

/**
 * A post joins a feed by reaching the feed's karma only if it gets there
 * within this long of being posted. That's how the feeds that ours take the
 * place of behaved: of the posts that reached their karma, they had the ones
 * that got there within about two weeks, and left out the ones that took
 * longer. Without this, old posts that drift past a threshold years later
 * would come up as new episodes.
 */
const KARMA_JOIN_WINDOW = "14 days";

/**
 * When a post joined a feed: when it reached the feed's karma, if it did that
 * soon enough after being posted, or when it was curated, for a feed that has
 * curated posts, whichever came first. Null for a post that isn't in the
 * feed.
 */
function getJoinedFeedAtExpression({ karmaDateField, includesCurated }: PodcastFeed, postsTableAlias: string): string {
  const joinedByKarmaAt = `
    CASE WHEN ${postsTableAlias}."${karmaDateField}" <= ${postsTableAlias}."postedAt" + INTERVAL '${KARMA_JOIN_WINDOW}'
    THEN ${postsTableAlias}."${karmaDateField}" END
  `;
  const joinedByCurationAt = `${postsTableAlias}."curatedDate"`;
  const joinDates = [
    ...(karmaDateField ? [joinedByKarmaAt] : []),
    ...(includesCurated ? [joinedByCurationAt] : []),
  ];
  return `LEAST(${joinDates.join(", ")})`;
}

/** Whether a post is in a feed: it has joined the feed, and it's listed */
function getInFeedCondition(podcastFeed: PodcastFeed, postsTableAlias: string): string {
  return `
    ${getJoinedFeedAtExpression(podcastFeed, postsTableAlias)} IS NOT NULL
    AND ${getViewablePostsSelector(postsTableAlias)}
  `;
}

class NarrationEpisodesRepo extends AbstractRepo<"NarrationEpisodes"> {
  constructor() {
    super(NarrationEpisodes);
  }

  /**
   * A feed's episodes, starting with the one whose post joined the feed
   * latest, and at most `limit` of them if that isn't null: the episodes that
   * are finished (see server/narration/generationClaims.ts), of the posts
   * that are in the feed.
   */
  getFeedEpisodes(podcastFeed: PodcastFeed, limit: number|null): Promise<PodcastFeedEpisodeRow[]> {
    return this.getRawDb().manyOrNone<PodcastFeedEpisodeRow>(`
      -- NarrationEpisodesRepo.getFeedEpisodes
      SELECT
        e.*,
        ${getJoinedFeedAtExpression(podcastFeed, "p")} AS "joinedFeedAt",
        l."guid" AS "legacyGuid"
      FROM "NarrationEpisodes" e
      JOIN "Posts" p ON p."_id" = e."postId"
      LEFT JOIN "NarrationEpisodeLegacyGuids" l ON l."postId" = e."postId" AND l."source" = $(legacyGuidSource)
      WHERE e."audioUrl" IS NOT NULL
      AND ${getInFeedCondition(podcastFeed, "p")}
      ORDER BY "joinedFeedAt" DESC, e."postId"
      LIMIT $(limit)
    `, { legacyGuidSource: podcastFeed.legacyGuidSource, limit });
  }

  /**
   * The posts that joined any of the given feeds after a time and have no
   * finished episode, starting with the one that was posted first.
   */
  async getPostIdsAwaitingEpisodes(podcastFeeds: PodcastFeed[], joinedAfter: Date): Promise<string[]> {
    const joinedFeedAtExpressions = podcastFeeds.map(podcastFeed => getJoinedFeedAtExpression(podcastFeed, "p"));
    const posts = await this.getRawDb().manyOrNone<{ _id: string }>(`
      -- NarrationEpisodesRepo.getPostIdsAwaitingEpisodes
      SELECT p."_id"
      FROM "Posts" p
      LEFT JOIN "NarrationEpisodes" e ON e."postId" = p."_id" AND e."audioUrl" IS NOT NULL
      WHERE e."_id" IS NULL
      AND GREATEST(${joinedFeedAtExpressions.join(", ")}) > $(joinedAfter)
      AND ${getViewablePostsSelector("p")}
      ORDER BY p."postedAt", p."_id"
    `, { joinedAfter });
    return posts.map(post => post._id);
  }

  /**
   * The posts in a feed that have no finished episode, starting with the one
   * that joined the feed latest. With `withinNewest`, only the ones among
   * that many of the feed's newest posts.
   */
  async getFeedPostIdsWithoutEpisodes(podcastFeed: PodcastFeed, withinNewest: number|null): Promise<string[]> {
    const posts = await this.getRawDb().manyOrNone<{ _id: string }>(`
      -- NarrationEpisodesRepo.getFeedPostIdsWithoutEpisodes
      SELECT f."_id"
      FROM (
        SELECT p."_id", ${getJoinedFeedAtExpression(podcastFeed, "p")} AS "joinedFeedAt"
        FROM "Posts" p
        WHERE ${getInFeedCondition(podcastFeed, "p")}
        ORDER BY "joinedFeedAt" DESC, p."_id"
        LIMIT $(withinNewest)
      ) f
      LEFT JOIN "NarrationEpisodes" e ON e."postId" = f."_id" AND e."audioUrl" IS NOT NULL
      WHERE e."_id" IS NULL
      ORDER BY f."joinedFeedAt" DESC, f."_id"
    `, { withinNewest });
    return posts.map(post => post._id);
  }
}

recordPerfMetrics(NarrationEpisodesRepo);

export default NarrationEpisodesRepo;
