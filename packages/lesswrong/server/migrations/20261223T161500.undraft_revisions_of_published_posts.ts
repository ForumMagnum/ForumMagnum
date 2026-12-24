/**
 * Editing a published post whose latest revision had a 0.x version number used
 * to create another 0.x revision, marked as a draft, which hid the post's body
 * from everyone except its author and admins.
 */
export const up = async ({db}: MigrationContext) => {
  await db.none(`
    UPDATE "Revisions" AS r
    SET "draft" = FALSE
    FROM "Posts" AS p
    WHERE p."contents_latest" = r."_id"
    AND p."draft" IS NOT TRUE
    AND r."draft" IS TRUE
  `);
}

export const down = async ({db}: MigrationContext) => {
}
