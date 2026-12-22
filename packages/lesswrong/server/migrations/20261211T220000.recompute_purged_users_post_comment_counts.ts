/**
 * Before #12934, purging a user (which sets reviewedByUserId and deleteContent
 * in the same update) raced comment approval against comment deletion, which
 * could leave Posts.commentCount and Posts.topLevelCommentCount too high.
 * This recomputes both counts for every post that has a comment by a purged
 * user, using the same criteria as commentIncludedInCounts.
 */
export const up = async ({db}: MigrationContext) => {
  await db.none(`
    WITH "affectedPosts" AS (
      SELECT DISTINCT c."postId"
      FROM "Comments" c
      JOIN "Users" u ON u._id = c."userId"
      WHERE u."deleteContent" IS TRUE
      AND c."postId" IS NOT NULL
    ),
    "correctCounts" AS (
      SELECT
        ap."postId",
        COUNT(c._id) AS "commentCount",
        COUNT(c._id) FILTER (WHERE c."parentCommentId" IS NULL) AS "topLevelCommentCount"
      FROM "affectedPosts" ap
      LEFT JOIN "Comments" c
        ON c."postId" = ap."postId"
        AND c."deleted" IS NOT TRUE
        AND c."rejected" IS NOT TRUE
        AND c."debateResponse" IS NOT TRUE
        AND c."authorIsUnreviewed" IS NOT TRUE
        AND c."draft" IS NOT TRUE
      GROUP BY ap."postId"
    )
    UPDATE "Posts" p
    SET
      "commentCount" = cc."commentCount",
      "topLevelCommentCount" = cc."topLevelCommentCount"
    FROM "correctCounts" cc
    WHERE p._id = cc."postId"
    AND (
      p."commentCount" IS DISTINCT FROM cc."commentCount"
      OR p."topLevelCommentCount" IS DISTINCT FROM cc."topLevelCommentCount"
    )
  `);
}

export const down = async ({db}: MigrationContext) => {
}
