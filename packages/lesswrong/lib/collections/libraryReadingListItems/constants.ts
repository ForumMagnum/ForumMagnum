export const libraryReadingListStages = ["queue", "reading", "read"] as const;
export type LibraryReadingListStage = typeof libraryReadingListStages[number];

export function isLibraryReadingListStage(stage: string | null): stage is LibraryReadingListStage {
  return libraryReadingListStages.some(s => s === stage);
}
