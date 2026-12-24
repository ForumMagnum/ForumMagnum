import chunk from "lodash/chunk";
import { contentEmbeddingModel, processEmbeddingDocuments } from "@/server/contentEmbeddings";
import ContentEmbeddingsRepo from "@/server/repos/ContentEmbeddingsRepo";
import { embeddedCollections, type EmbeddedCollectionName } from "@/server/repos/embeddedDocuments";

export async function backfillContentEmbeddings(collectionName: EmbeddedCollectionName, {dryRun = true, limit = Infinity, concurrency = 1, afterId = ""} = {}) {
  if (!(collectionName in embeddedCollections)) throw new Error("Choose Posts, Comments or Tags");
  if (typeof dryRun !== "boolean") throw new Error("Expected dryRun to be a boolean");
  if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error("Expected a positive limit");
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) throw new Error("Expected positive concurrency");
  const repo = new ContentEmbeddingsRepo();
  const batchSize = collectionName === "Comments" ? 256 : 64;
  const total = {documents: 0, chunks: 0, characters: 0, reused: 0, written: 0, tokens: 0, lastId: afterId};
  while (total.documents < limit) {
    const size = Math.min(batchSize * concurrency, limit - total.documents);
    const documents = await repo.pending(collectionName, contentEmbeddingModel, {after: total.lastId, limit: size});
    if (!documents.length) break;
    const pending = [];
    for (const group of chunk(documents, batchSize)) pending.push(processEmbeddingDocuments(repo, collectionName, group, dryRun));
    const batches = await Promise.all(pending);
    for (const batch of batches) {
      total.documents += batch.documents;
      total.chunks += batch.chunks;
      total.characters += batch.characters;
      total.reused += batch.reused;
      total.written += batch.written;
      total.tokens += batch.tokens;
    }
    total.lastId = documents[documents.length - 1].id;
    if (!dryRun && limit === Infinity) {
      // eslint-disable-next-line no-console
      console.log("Content embeddings", collectionName, JSON.stringify(total));
    }
    if (documents.length < size) break;
  }
  return total;
}
