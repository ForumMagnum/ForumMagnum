import NarrationEpisodeLegacyGuids from "../collections/narrationEpisodeLegacyGuids/collection";
import NarrationEpisodes from "../collections/narrationEpisodes/collection";
import { addField, createTable, dropField, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, NarrationEpisodeLegacyGuids);
  // The IDs that were being kept on the episodes themselves. An episode has
  // at most one, so its own ID does for the ID of the row that it becomes.
  await db.none(`
    INSERT INTO "NarrationEpisodeLegacyGuids" ("_id", "postId", "source", "guid")
    SELECT e."_id", e."postId", 'type3', e."type3EpisodeGuid"
    FROM "NarrationEpisodes" e
    WHERE e."type3EpisodeGuid" IS NOT NULL
    ON CONFLICT DO NOTHING
  `);
  await addField(db, NarrationEpisodes, "excerpt");
};

export const down = async ({db}: MigrationContext) => {
  await dropField(db, NarrationEpisodes, "excerpt");
  await dropTable(db, NarrationEpisodeLegacyGuids);
};
