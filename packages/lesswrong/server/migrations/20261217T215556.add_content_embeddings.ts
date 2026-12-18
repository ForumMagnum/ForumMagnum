import ContentEmbeddings, { contentEmbeddingIndex } from "../collections/contentEmbeddings/collection";
import ContentEmbeddingSources from "../collections/contentEmbeddingSources/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, ContentEmbeddingSources);
  await createTable(db, ContentEmbeddings);
  await db.none(contentEmbeddingIndex);
};

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, ContentEmbeddings);
  await dropTable(db, ContentEmbeddingSources);
};
