import NarrationEpisodes from "@/server/collections/narrationEpisodes/collection";
import type { PodcastFeed } from "@/server/narration/narrationEpisodes";
import AbstractRepo from "./AbstractRepo";
import { getViewablePostsSelector } from "./helpers";
import { recordPerfMetrics } from "./perfMetricWrapper";

class NarrationEpisodesRepo extends AbstractRepo<"NarrationEpisodes"> {
  constructor() {
    super(NarrationEpisodes);
  }

  /**
   * The episodes of the posts that have a date in the given field, starting
   * with the one whose date is latest. Only episodes that are finished (see
   * server/narration/generationClaims.ts), of posts that are listed.
   */
  getLatestByPostDate(postDateField: PodcastFeed["postDateField"], limit: number): Promise<DbNarrationEpisode[]> {
    return this.any(`
      -- NarrationEpisodesRepo.getLatestByPostDate
      SELECT e.*
      FROM "NarrationEpisodes" e
      JOIN "Posts" p ON p."_id" = e."postId"
      WHERE e."audioUrl" IS NOT NULL
      AND p.$(postDateField:name) IS NOT NULL
      AND ${getViewablePostsSelector("p")}
      ORDER BY p.$(postDateField:name) DESC
      LIMIT $(limit)
    `, { postDateField, limit });
  }
}

recordPerfMetrics(NarrationEpisodesRepo);

export default NarrationEpisodesRepo;
