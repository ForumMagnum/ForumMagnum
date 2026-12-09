import { getEditableFieldsByCollection } from "../editor/editableSchemaFieldHelpers";
import { dropField } from "../migrations/meta/utils";
import { getSqlClientOrThrow } from "../sql/sqlClient";
import { registerMigration } from "./migrationUtils";

const ASSERT_BATCH_SIZE = 10000;
const STRIP_BATCH_SIZE = 500;
const MAX_LOGGED_SKIPPED_IDS = 50;

async function inlineColumnExists(db: SqlClient): Promise<boolean> {
  const column = await db.oneOrNone(`
    -- dropOriginalContentsFromRevs.inlineColumnExists
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Revisions'
      AND column_name = 'originalContents'
  `);
  return !!column;
}

/**
 * Dropping the inline column is irreversible, so refuse to run while any
 * revision has inline contents but no RevisionOriginalContents row: either its
 * `originalContentsId` is null, or the row it points to doesn't exist (as on a
 * dev DB whose mirror doesn't refresh RevisionOriginalContents). Rerun
 * `backfillRevisionOriginalContents` to fix these. Checked in batches, since a
 * single scan of Revisions can exceed the statement timeout.
 *
 * Also refuse while two revisions point at the same row. Revisions cloned with
 * raw SQL have ended up that way with different inline contents, which a
 * single row can't hold.
 */
async function assertOriginalContentsBackfilled(db: SqlClient) {
  const sharedRow = await db.oneOrNone<{ originalContentsId: string }>(`
    -- dropOriginalContentsFromRevs.assertOriginalContentsBackfilled.sharedRows
    SELECT "originalContentsId"
    FROM "Revisions"
    WHERE "originalContentsId" IS NOT NULL
    GROUP BY "originalContentsId"
    HAVING COUNT(*) > 1
    LIMIT 1
  `);
  if (sharedRow) {
    throw new Error(`More than one revision uses RevisionOriginalContents row ${sharedRow.originalContentsId}; give each its own row, holding its own contents, before dropping the column`);
  }

  let lastId = "";
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { batchLastId, missingId } = await db.one<{ batchLastId: string | null, missingId: string | null }>(`
      -- dropOriginalContentsFromRevs.assertOriginalContentsBackfilled
      WITH batch AS (
        SELECT _id, "originalContentsId", "originalContents" IS NOT NULL AS "hasInlineContents"
        FROM "Revisions"
        WHERE _id > $1
        ORDER BY _id
        LIMIT $2
      )
      SELECT
        (SELECT MAX(_id) FROM batch) AS "batchLastId",
        (
          SELECT b._id
          FROM batch b
          WHERE b."hasInlineContents"
            AND NOT EXISTS (
              SELECT 1 FROM "RevisionOriginalContents" roc WHERE roc._id = b."originalContentsId"
            )
          LIMIT 1
        ) AS "missingId"
    `, [lastId, ASSERT_BATCH_SIZE]);

    if (missingId) {
      throw new Error(`Revision ${missingId} has inline originalContents but no RevisionOriginalContents row; run backfillRevisionOriginalContents before dropping the column`);
    }
    if (!batchLastId) {
      return;
    }
    lastId = batchLastId;
  }
}

/**
 * Remove the copy of the original contents from a denormalized editable field,
 * on documents whose latest revision has a RevisionOriginalContents row with
 * the same contents (ignoring `yjsState`, which older copies don't have). Other
 * documents keep their copy, since it may be the only one, and are logged for
 * review; `getDenormalizedEditableResolver` falls back to it when there's no
 * stored revision to load the contents from.
 */
async function stripDenormalizedOriginalContents(db: SqlClient, collectionName: CollectionNameString, fieldName: string) {
  let lastId = "";
  let strippedTotal = 0;
  const skippedIds: string[] = [];

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { batchLastId, strippedCount, batchSkippedIds } = await db.one<{
      batchLastId: string | null,
      strippedCount: number,
      batchSkippedIds: string[],
    }>(`
      -- dropOriginalContentsFromRevs.stripDenormalizedOriginalContents
      WITH batch AS (
        SELECT _id
        FROM "${collectionName}"
        WHERE _id > $1
          AND "${fieldName}" ? 'originalContents'
        ORDER BY _id
        LIMIT $2
      ),
      stripped AS (
        UPDATE "${collectionName}" d
        SET "${fieldName}" = d."${fieldName}" - 'originalContents'
        FROM batch
        WHERE d._id = batch._id
          AND (
            -- No contents in the copy, so there's nothing to keep
            JSONB_TYPEOF(d."${fieldName}"->'originalContents') IS DISTINCT FROM 'object'
            OR EXISTS (
              SELECT 1
              FROM "Revisions" r
              JOIN "RevisionOriginalContents" roc ON roc._id = r."originalContentsId"
              WHERE r._id = d."${fieldName}_latest"
                AND CASE
                  WHEN JSONB_TYPEOF(roc."originalContents") = 'object'
                    THEN (roc."originalContents" - 'yjsState') = ((d."${fieldName}"->'originalContents') - 'yjsState')
                  ELSE FALSE
                END
            )
          )
        RETURNING d._id
      )
      SELECT
        (SELECT MAX(_id) FROM batch) AS "batchLastId",
        (SELECT COUNT(*) FROM stripped)::INTEGER AS "strippedCount",
        ARRAY(SELECT _id FROM batch EXCEPT SELECT _id FROM stripped) AS "batchSkippedIds"
    `, [lastId, STRIP_BATCH_SIZE]);

    if (!batchLastId) {
      break;
    }
    lastId = batchLastId;
    strippedTotal += strippedCount;
    skippedIds.push(...batchSkippedIds);
  }

  // eslint-disable-next-line no-console
  console.log(`dropOriginalContentsFromRevs: ${collectionName}.${fieldName}: stripped ${strippedTotal}, kept ${skippedIds.length}`);
  if (skippedIds.length > 0) {
    // eslint-disable-next-line no-console
    console.log(`dropOriginalContentsFromRevs: ${collectionName}.${fieldName}: kept the copy on documents whose latest revision has no stored contents or different ones: ${skippedIds.slice(0, MAX_LOGGED_SKIPPED_IDS).join(", ")}${skippedIds.length > MAX_LOGGED_SKIPPED_IDS ? ", ..." : ""}`);
  }
}

/**
 * Stage 2 of moving revision contents into RevisionOriginalContents. Run this
 * after deploying the code that stops writing `Revisions.originalContents`,
 * once `backfillRevisionOriginalContents` has been run to completion after the
 * last time any code that predates RevisionOriginalContents ran.
 *
 * Until the column is dropped, code from stage 1 (a rollback, or an older
 * branch running against the same database) reads the inline column first,
 * which is no longer updated when a revision's contents are updated in place
 * (ckEditor collaborative autosaves). Once it's dropped, that code can't
 * create revisions at all, so there's no rolling back past this migration.
 */
export default registerMigration({
  name: "dropOriginalContentsFromRevs",
  dateWritten: "2026-05-26",
  idempotent: true,
  action: async () => {
    const db = getSqlClientOrThrow();
    const hasInlineColumn = await inlineColumnExists(db);
    if (hasInlineColumn) {
      await assertOriginalContentsBackfilled(db);
    }

    for (const [collectionName, editableFields] of Object.entries(getEditableFieldsByCollection())) {
      for (const [fieldName, fieldSpec] of Object.entries(editableFields)) {
        if (!fieldSpec.graphql.editableFieldOptions.normalized) {
          await stripDenormalizedOriginalContents(db, collectionName as CollectionNameString, fieldName);
        }
      }
    }

    if (hasInlineColumn) {
      // Checked again because stripping the denormalized copies takes a long
      // time, during which code that predates RevisionOriginalContents could
      // have written more revisions.
      await assertOriginalContentsBackfilled(db);
      // Dropping the column needs an exclusive lock on Revisions. Rather than
      // queueing behind long-running queries (and blocking everything queued
      // behind it), give up quickly; rerun the migration to retry.
      await db.tx(async (tx) => {
        await tx.none(`SET LOCAL lock_timeout = '10s'`);
        await dropField(tx, "Revisions", "originalContents");
      });
    }
  },
});
