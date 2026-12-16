import ResearchEmbeddings from "../collections/researchEmbeddings/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, ResearchEmbeddings);
};

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, ResearchEmbeddings);
};
