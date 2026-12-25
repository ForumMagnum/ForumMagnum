/* eslint-disable no-console */
import chunk from "lodash/chunk";
import sumBy from "lodash/sumBy";
import { processEmbeddingDocuments } from "@/server/contentEmbeddings";
import ContentEmbeddingsRepo, { type PendingEmbeddingDocument } from "@/server/repos/ContentEmbeddingsRepo";
import type { EmbeddedCollectionName } from "@/server/repos/embeddedDocuments";
import { contentEmbeddingModel } from "@/server/voyage/contextualEmbeddings";

const groupSizes: Record<EmbeddedCollectionName, number> = {Posts: 16, Comments: 256, Tags: 16};

const totalNames = ["documents", "unchanged", "chunks", "characters", "tokens", "failed"] as const;
type BackfillTotals = Record<typeof totalNames[number], number>;

function addTotals(totals: BackfillTotals[]): BackfillTotals {
  const [documents, unchanged, chunks, characters, tokens, failed] = totalNames.map(name => sumBy(totals, name));
  return {documents, unchanged, chunks, characters, tokens, failed};
}

async function backfillGroup(
  repo: ContentEmbeddingsRepo, collectionName: EmbeddedCollectionName, group: PendingEmbeddingDocument[], dryRun: boolean,
): Promise<BackfillTotals> {
  try {
    return {...await processEmbeddingDocuments(repo, collectionName, group, dryRun), failed: 0};
  } catch (error) {
    console.error(`Failed to embed ${collectionName} ${group[0].id} to ${group[group.length - 1].id}`, error);
    return {documents: group.length, unchanged: 0, chunks: 0, characters: 0, tokens: 0, failed: group.length};
  }
}

/** Skips documents that are up to date, so running it again retries only the ones that failed */
export async function backfillContentEmbeddings(collectionName: EmbeddedCollectionName, {dryRun = true, limit = Infinity, concurrency = 1} = {}) {
  const repo = new ContentEmbeddingsRepo();
  const groupSize = groupSizes[collectionName];
  let totals = addTotals([]);
  let after = "";
  while (totals.documents < limit) {
    const documents = await repo.pending(collectionName, contentEmbeddingModel, {
      after, limit: Math.min(groupSize * concurrency, limit - totals.documents),
    });
    if (!documents.length) break;
    const results = await Promise.all(chunk(documents, groupSize).map(group => backfillGroup(repo, collectionName, group, dryRun)));
    if (results.every(({failed}) => failed)) throw new Error(`Stopped, because every group after "${after}" failed`);
    totals = addTotals([totals, ...results]);
    after = documents[documents.length - 1].id;
    console.log(`${collectionName} up to ${after}`, JSON.stringify(totals));
  }
  return totals;
}
