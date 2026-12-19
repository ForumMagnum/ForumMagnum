import ContentEmbeddingChunks, { contentEmbeddingIndex } from "../collections/contentEmbeddingChunks/collection";
import ContentEmbeddingDocuments from "../collections/contentEmbeddingDocuments/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, ContentEmbeddingDocuments);
  await createTable(db, ContentEmbeddingChunks);
  await db.none(contentEmbeddingIndex);
};

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, ContentEmbeddingChunks);
  await dropTable(db, ContentEmbeddingDocuments);
};
