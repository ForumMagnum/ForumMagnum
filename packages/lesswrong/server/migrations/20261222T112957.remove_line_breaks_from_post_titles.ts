export const up = async ({db}: MigrationContext) => {
  await db.none(`
    UPDATE "Posts"
    SET "title" = btrim(regexp_replace("title", '\\s*[\\r\\n\\u2028\\u2029]\\s*', ' ', 'g'))
    WHERE "title" ~ '[\\r\\n\\u2028\\u2029]'
  `);
}

export const down = async ({db}: MigrationContext) => {
}
