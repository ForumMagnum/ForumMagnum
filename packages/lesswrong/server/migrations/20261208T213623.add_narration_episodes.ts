import NarrationEpisodes from "../collections/narrationEpisodes/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, NarrationEpisodes);
}

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, NarrationEpisodes);
}
