import { randomId } from "@/lib/random";
import { getSqlClientOrThrow } from "@/server/sql/sqlClient";
import { registerMigration } from "./migrationUtils";

const batchSize = 500;

/**
 * Create RevisionOriginalContents rows for revisions which have inline contents
 * but no row: either their `originalContentsId` is null, or it points to a row
 * that doesn't exist (as on a dev DB whose mirror doesn't refresh
 * RevisionOriginalContents).
 */
async function backfillBatch(db: SqlClient, revisionIds: string[]): Promise<number> {
  const originalContentsIds = revisionIds.map(() => randomId());

  return await db.result(`
    WITH mapping AS (
      SELECT *
      FROM unnest($1::VARCHAR(27)[], $2::VARCHAR(27)[]) AS m("revisionId", "originalContentsId")
    ),
    missing AS (
      SELECT m."revisionId", m."originalContentsId", r."originalContentsId" AS "previousOriginalContentsId"
      FROM mapping m
      JOIN "Revisions" r ON r._id = m."revisionId"
      WHERE r."originalContents" IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM "RevisionOriginalContents" roc WHERE roc._id = r."originalContentsId"
        )
    ),
    inserted AS (
      INSERT INTO "RevisionOriginalContents" (_id, "createdAt", "originalContents")
      SELECT
        missing."originalContentsId",
        CURRENT_TIMESTAMP,
        r."originalContents"
      FROM missing
      JOIN "Revisions" r ON r._id = missing."revisionId"
      RETURNING _id
    )
    UPDATE "Revisions" r
    SET "originalContentsId" = missing."originalContentsId"
    FROM missing
    JOIN inserted i ON i._id = missing."originalContentsId"
    WHERE r._id = missing."revisionId"
      -- If the revision got its own RevisionOriginalContents row concurrently
      -- (eg from updateOriginalContentsForRevision), that row is newer than the
      -- inline contents we copied, so don't repoint the revision (the row we
      -- just inserted is then left unreferenced, which is harmless)
      AND r."originalContentsId" IS NOT DISTINCT FROM missing."previousOriginalContentsId"
  `, [revisionIds, originalContentsIds], (result) => result.rowCount);
}

/**
 * Copy the inline `Revisions.originalContents` column into RevisionOriginalContents
 * rows, for revisions that don't have one (see `backfillBatch`). This only works
 * until `dropOriginalContentsFromRevs` drops the inline column.
 *
 * In stage 1 this also brought existing rows up to date with the inline column,
 * which was authoritative then. Now the rows are authoritative, and the inline
 * column goes stale when contents are updated in place, so existing rows are
 * left alone.
 */
export default registerMigration({
  name: "backfillRevisionOriginalContents",
  dateWritten: "2026-04-24",
  idempotent: true,
  action: async () => {
    const db = getSqlClientOrThrow();
    let createdTotal = 0;
    // Paginate by _id rather than rescanning from the start of the table each
    // batch, which would make the whole run quadratic in the table size
    let lastId = "";

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const rows = await db.any<{ _id: string }>(`
        SELECT _id
        FROM "Revisions"
        WHERE _id > $1
          AND "originalContents" IS NOT NULL
        ORDER BY _id
        LIMIT $2
      `, [lastId, batchSize]);

      if (rows.length === 0) {
        break;
      }
      lastId = rows[rows.length - 1]._id;

      const createdCount = await backfillBatch(db, rows.map((row) => row._id));
      createdTotal += createdCount;
      // eslint-disable-next-line no-console
      console.log(`backfillRevisionOriginalContents: created ${createdCount} rows (${createdTotal} total so far)`);
    }

    // eslint-disable-next-line no-console
    console.log(`backfillRevisionOriginalContents: done, ${createdTotal} rows created`);
  },
});
