import NarrationRecordings from "../collections/narrationRecordings/collection";
import NarrationRecordingAlignments from "../collections/narrationRecordingAlignments/collection";
import { createTable, dropTable } from "./meta/utils";

export const up = async ({db}: MigrationContext) => {
  await createTable(db, NarrationRecordings);
  await createTable(db, NarrationRecordingAlignments);
}

export const down = async ({db}: MigrationContext) => {
  await dropTable(db, NarrationRecordingAlignments);
  await dropTable(db, NarrationRecordings);
}
