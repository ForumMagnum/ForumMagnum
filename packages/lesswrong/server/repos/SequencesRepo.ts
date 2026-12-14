import AbstractRepo from "./AbstractRepo";
import Sequences from "../../server/collections/sequences/collection";
import keyBy from "lodash/keyBy";
import { getCreditedAuthorSelector, getSearchablePostsSelector, getUndeletedUserSelector, getViewablePostsSelector, withSearchDocumentHash } from "./helpers";
import { recordPerfMetrics } from "./perfMetricWrapper";
import { READ_WORDS_PER_MINUTE } from "@/lib/collections/posts/constants";

class SequencesRepo extends AbstractRepo<"Sequences"> {
  constructor() {
    super(Sequences);
  }

  private getSearchDocumentQuery(): string {
    return `
      -- SequencesRepo.getSearchDocumentQuery
      SELECT
        s."_id",
        s."_id" AS "objectID",
        s."title",
        author."_id" AS "userId",
        COALESCE(collected."authorIds", ARRAY[]::TEXT[]) AS "collectedAuthorIds",
        COALESCE(collected."baseScore", 0) AS "baseScore",
        s."createdAt",
        EXTRACT(EPOCH FROM s."createdAt") * 1000 AS "publicDateMs",
        COALESCE(s."isDeleted", FALSE) AS "isDeleted",
        COALESCE(s."draft", FALSE) AS "draft",
        COALESCE(s."hidden", FALSE) AS "hidden",
        COALESCE(s."af", FALSE) AS "af",
        s."curatedOrder" IS NOT NULL AS "curated",
        s."bannerImageId",
        author."slug" AS "authorSlug",
        author."displayName" AS "authorDisplayName",
        author."username" AS "authorUserName",
        s."contents"->>'html' AS "plaintextDescription",
        NOW() AS "exportedAt"
      FROM "Sequences" s
      LEFT JOIN "Users" author on s."userId" = author."_id" AND ${getUndeletedUserSelector("author")}
      LEFT JOIN LATERAL (
        SELECT
          ARRAY(
            SELECT DISTINCT postAuthor."_id"
            FROM "Posts" p
            JOIN "Users" postAuthor ON postAuthor."_id" = ANY(ARRAY[p."userId"] || COALESCE(p."coauthorUserIds", ARRAY[]::TEXT[]))
            WHERE p."_id" = ANY(public_posts.ids)
              AND ${getCreditedAuthorSelector("postAuthor", "p")}
          ) AS "authorIds",
          (SELECT AVG(p."baseScore") FROM "Posts" p WHERE p."_id" = ANY(public_posts.ids)) AS "baseScore"
        FROM (
          SELECT ARRAY_AGG(DISTINCT p."_id") AS ids
          FROM "Chapters" c
          JOIN "Posts" p ON p."_id" = ANY(c."postIds")
          WHERE c."sequenceId" = s."_id"
            AND ${getSearchablePostsSelector("p")}
        ) public_posts
      ) collected ON TRUE
    `;
  }

  getSearchDocumentById(id: string): Promise<SearchSequence | null> {
    return this.getRawDb().oneOrNone(`
      -- SequencesRepo.getSearchDocumentById
      ${withSearchDocumentHash(`
        ${this.getSearchDocumentQuery()}
        WHERE s."_id" = $1
      `)}
    `, [id]);
  }

  getSearchDocuments(limit: number, afterId: string | null): Promise<SearchSequence[]> {
    return this.getRawDb().any(`
      -- SequencesRepo.getSearchDocuments
      ${withSearchDocumentHash(this.getSearchDocumentPage())}
    `, [limit, afterId]);
  }

  getSearchDocumentsByIds(ids: string[]): Promise<SearchSequence[]> {
    return this.getRawDb().any(`
      -- SequencesRepo.getSearchDocumentsByIds
      ${withSearchDocumentHash(`
        ${this.getSearchDocumentQuery()}
        WHERE s."_id" = ANY($1)
      `)}
    `, [ids]);
  }

  getSearchDocumentHashes(limit: number, afterId: string | null): Promise<SearchDocumentHash[]> {
    return this.getRawDb().any(`
      -- SequencesRepo.getSearchDocumentHashes
      ${withSearchDocumentHash(this.getSearchDocumentPage(), {hashOnly: true})}
    `, [limit, afterId]);
  }

  private getSearchDocumentPage(): string {
    return `
      ${this.getSearchDocumentQuery()}
      WHERE ($2::TEXT IS NULL OR s."_id" > $2)
      ORDER BY s."_id"
      LIMIT $1
    `;
  }

  async countSearchDocuments(): Promise<number> {
    const {count} = await this.getRawDb().one(`SELECT COUNT(*) FROM "Sequences"`);
    return count;
  }

  /**
   * The total number of posts for the sequences with the given ids, returned in the same order as the ids.
   */
  async postsCount(sequenceIds: string[]): Promise<number[]> {
    const query = `
      -- SequencesRepo.postsCount
      SELECT
        s._id as _id,
        count(*) as total_count
      FROM
        "Sequences" s
        LEFT JOIN "Chapters" c ON s._id = c."sequenceId"
        INNER JOIN "Posts" p ON p._id = ANY(c."postIds") AND (${getViewablePostsSelector("p")})
      WHERE
        s._id = ANY($1)
      GROUP BY s._id
    `;
  
    const results = await this.getRawDb().any<{_id: string, total_count: string}>(query, [sequenceIds]);
    const resultsById = keyBy(results, '_id')
    return sequenceIds.map(id => {
      const result = resultsById[id];
      return result ? parseInt(result.total_count, 10) : 0;
    })
  }

  /**
   * The number of read posts for the given (sequenceId, userId) combinations, returned in the order given.
   */
  async readPostsCount(params: { sequenceId: string; userId: string }[]): Promise<number[]> {
    const sequenceIds = params.map(p => p.sequenceId);
    const userIds = params.map(p => p.userId);
  
    const query = `
      -- SequencesRepo.readPostsCount
      SELECT
        s._id || '-' || rs."userId" as composite_id,
        count(*) AS read_count
      FROM
        "Sequences" s
        LEFT JOIN "Chapters" c ON s._id = c."sequenceId"
        INNER JOIN "ReadStatuses" rs ON rs."userId" = ANY($2) AND rs."postId" = ANY(c."postIds") AND rs."isRead" = TRUE
        INNER JOIN "Posts" p ON p._id = rs."postId" AND (${getViewablePostsSelector("p")})
      WHERE
        s._id = ANY($1)
      GROUP BY composite_id
    `;
  
    const results = await this.getRawDb().any<{ composite_id: string, read_count: string }>(query, [sequenceIds, userIds]);
    const resultsById = keyBy(results, 'composite_id');
  
    return params.map(param => {
      const compositeId = `${param.sequenceId}-${param.userId}`;
      const result = resultsById[compositeId];
      return result ? parseInt(result.read_count, 10) : 0
    });
  }

  async getSequenceWordCountAndReadTime(sequenceId: string): Promise<{ totalWordCount: number, totalReadTime: number }> {
    const result = await this.getRawDb().oneOrNone<{ totalWordCount: number, totalReadTime: number }>(`
      -- SequencesRepo.getSequenceWordCountAndReadTime
      SELECT
        COALESCE(SUM(r."wordCount"), 0) as "totalWordCount",
        COALESCE(SUM(
          CASE
            WHEN p."readTimeMinutesOverride" IS NOT NULL THEN GREATEST(1, ROUND(p."readTimeMinutesOverride"))
            ELSE GREATEST(1, ROUND(COALESCE(r."wordCount", 0) / $(readWordsPerMinute)))
          END
        ), 0) as "totalReadTime"
      FROM "Sequences" s
      JOIN "Chapters" c ON c."sequenceId" = s."_id"
      CROSS JOIN UNNEST(c."postIds") AS post_id
      JOIN "Posts" p ON p."_id" = post_id
      JOIN "Revisions" r ON r."_id" = p."contents_latest"
      WHERE s."_id" = $(sequenceId)
      AND ${getViewablePostsSelector("p")}
    `, {
      sequenceId,
      readWordsPerMinute: READ_WORDS_PER_MINUTE,
    });

    return {
      totalWordCount: result?.totalWordCount ?? 0,
      totalReadTime: result?.totalReadTime ?? 0,
    };
  }
}

recordPerfMetrics(SequencesRepo);

export default SequencesRepo;
