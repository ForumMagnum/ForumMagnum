import NarrationEpisodeChapters from "../collections/narrationEpisodeChapters/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, NarrationEpisodeChapters);
};

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, NarrationEpisodeChapters);
};
