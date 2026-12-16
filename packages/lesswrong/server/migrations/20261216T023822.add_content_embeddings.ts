import ContentEmbeddings from "../collections/contentEmbeddings/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, ContentEmbeddings);
};

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, ContentEmbeddings);
};
