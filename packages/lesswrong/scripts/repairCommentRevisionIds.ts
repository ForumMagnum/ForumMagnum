import { postStatuses } from "@/lib/collections/posts/constants";
import { forumTypeSetting } from "@/lib/forumTypeUtils";
import { hideUnreviewedAuthorCommentsSettings } from "@/lib/instanceSettings";
import { getViewableTagsSelector } from "@/server/repos/helpers";
import { getSqlClientOrThrow } from "@/server/sql/sqlClient";

interface BatchResult {
  lastId: string | null
  scanned: number
  matched: number
  repaired: number
}

const applyRepairs = `
  , repaired AS (
    UPDATE "Comments" c
    SET contents_latest = m.revision
    FROM matches m JOIN batch b ON b._id = m._id
    WHERE c._id = m._id AND c.contents_latest IS NULL AND c.contents = b.contents
    RETURNING c._id
  )
`;

export async function repairCommentRevisionIds({ dryRun = true, limit = Infinity, batchSize = 500, afterId = "" } = {}) {
  if (typeof dryRun !== "boolean") throw new Error("Expected dryRun to be a boolean");
  if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error("Expected a positive limit");
  if (!Number.isSafeInteger(batchSize) || batchSize < 1) throw new Error("Expected a positive batch size");
  if (typeof afterId !== "string" || !/^[a-zA-Z0-9_-]{0,27}$/.test(afterId)) throw new Error("Invalid afterId");

  const totals = { scanned: 0, matched: 0, repaired: 0, lastId: afterId };
  while (totals.scanned < limit) {
    const size = Math.min(batchSize, limit - totals.scanned);
    const result = await runBatch({ afterId: totals.lastId, size, dryRun });
    if (!result.lastId) break;
    totals.scanned += result.scanned;
    totals.matched += result.matched;
    totals.repaired += result.repaired;
    totals.lastId = result.lastId;
    // eslint-disable-next-line no-console
    console.log("Comment revision IDs", JSON.stringify({ dryRun, ...totals }));
    if (result.scanned < size) break;
  }
  return totals;
}

// After a repair, finding the last few candidates in _id order can time out.
// Check the remaining matches in one unordered read-only scan.
export async function checkRemainingCommentRevisionIds() {
  const { scanned, matched } = await runBatch();
  return { scanned, matched };
}

async function runBatch(page?: { afterId: string, size: number, dryRun: boolean }) {
  const db = getSqlClientOrThrow();
  const hideSince = hideUnreviewedAuthorCommentsSettings.get(forumTypeSetting.get());
  const write = page?.dryRun === false;
  return db.one<BatchResult>(`
    WITH batch AS MATERIALIZED (
      SELECT c._id, c.contents
      FROM "Comments" c
      LEFT JOIN "Posts" p ON p._id = c."postId"
      LEFT JOIN "Tags" t ON t._id = c."tagId"
      WHERE ${page ? "c._id > $(afterId) AND " : ""}c.contents_latest IS NULL AND c.contents->>'html' <> ''
        AND c.draft IS FALSE AND c."postedAt" <= NOW()
        AND c.deleted IS NOT TRUE AND c."deletedPublic" IS NOT TRUE
        AND c.rejected IS NOT TRUE AND c.spam IS NOT TRUE AND c.retracted IS NOT TRUE
        ${hideSince ? `AND (c."authorIsUnreviewed" IS NOT TRUE OR c."postedAt" <= $(hideSince))` : ""}
        AND (c."postId" IS NOT NULL OR c."tagId" IS NOT NULL)
        AND (c."postId" IS NULL OR (
          p.status = $(approved) AND p.draft IS FALSE AND p."deletedDraft" IS NOT TRUE
          AND p."postedAt" <= NOW() AND p."isFuture" IS NOT TRUE AND p.unlisted IS NOT TRUE
          AND p."onlyVisibleToLoggedIn" IS NOT TRUE AND p."onlyVisibleToEstablishedAccounts" IS NOT TRUE
          AND p."hiddenRelatedQuestion" IS NOT TRUE AND p.rejected IS NOT TRUE AND p."authorIsUnreviewed" IS NOT TRUE
        ))
        AND (c."tagId" IS NULL OR (${getViewableTagsSelector("t")} AND t."isPlaceholderPage" IS NOT TRUE))
      ${page ? "ORDER BY c._id LIMIT $(size)" : ""}
    ), matches AS (
      SELECT b._id, MIN(r._id) AS revision
      FROM batch b
      CROSS JOIN LATERAL (
        SELECT _id, "editedAt", version, html, "originalContentsId"
        FROM "Revisions"
        WHERE "documentId" = b._id AND "collectionName" = 'Comments' AND "fieldName" = 'contents'
          AND draft IS NOT TRUE
        ORDER BY "editedAt" DESC FETCH FIRST ROW WITH TIES
      ) r
      JOIN "RevisionOriginalContents" o ON o._id = r."originalContentsId"
      WHERE r.html = b.contents->>'html' AND r.version = b.contents->>'version'
        AND r."editedAt" = (b.contents->>'editedAt')::timestamptz
        AND o."originalContents" = b.contents->'originalContents'
      GROUP BY b._id HAVING COUNT(*) = 1
    )
    ${write ? applyRepairs : ""}
    SELECT MAX(_id) AS "lastId", COUNT(*)::int AS scanned,
      (SELECT COUNT(*)::int FROM matches) AS matched,
      ${write ? "(SELECT COUNT(*)::int FROM repaired)" : "0"} AS repaired
    FROM batch
  `, { afterId: page?.afterId, size: page?.size, hideSince, approved: postStatuses.STATUS_APPROVED });
}
