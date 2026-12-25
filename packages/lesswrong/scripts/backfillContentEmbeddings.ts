/* eslint-disable no-console */
import chunk from "lodash/chunk";
import sumBy from "lodash/sumBy";
import { processEmbeddingDocuments } from "@/server/contentEmbeddings";
import ContentEmbeddingsRepo, { type PendingEmbeddingDocument } from "@/server/repos/ContentEmbeddingsRepo";
import type { EmbeddedCollectionName } from "@/server/repos/embeddedDocuments";
import { isVoyageUnavailable } from "@/server/voyage/contextualEmbeddings";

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
    if (isVoyageUnavailable(error)) throw error;
    if (group.length > 1) {
      const results: BackfillTotals[] = [];
      for (const document of group) results.push(await backfillGroup(repo, collectionName, [document], dryRun));
      return addTotals(results);
    }
    console.error(`Failed to embed ${collectionName} ${group[0].id}`, error);
    return {...addTotals([]), documents: 1, failed: 1};
  }
}

export async function backfillContentEmbeddings(collectionName: EmbeddedCollectionName, {dryRun = true, limit = Infinity, concurrency = 1} = {}) {
  const repo = new ContentEmbeddingsRepo();
  const groupSize = groupSizes[collectionName];
  let totals = addTotals([]);
  let after = "";
  while (totals.documents < limit) {
    const documents = await repo.pending(collectionName, {
      after, limit: Math.min(groupSize * concurrency, limit - totals.documents),
    });
    if (!documents.length) break;
    const results = await Promise.all(chunk(documents, groupSize).map(group => backfillGroup(repo, collectionName, group, dryRun)));
    totals = addTotals([totals, ...results]);
    after = documents[documents.length - 1].id;
    console.log(`${collectionName} up to ${after}`, JSON.stringify(totals));
  }
  return totals;
}
