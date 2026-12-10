import LibraryReadingListItems from "../collections/libraryReadingListItems/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, LibraryReadingListItems);
}

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, LibraryReadingListItems);
}
