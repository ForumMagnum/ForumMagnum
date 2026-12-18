import chunk from "lodash/chunk";
import { contentEmbeddingModel, processSources } from "@/server/contentEmbeddings";
import ContentEmbeddingsRepo, { type EmbeddingSourceType } from "@/server/repos/ContentEmbeddingsRepo";

export async function backfillContentEmbeddings(kind: EmbeddingSourceType, {dryRun = true, limit = Infinity, concurrency = 1, afterId = ""} = {}) {
  if (kind !== "post" && kind !== "comment") throw new Error("Choose post or comment");
  if (typeof dryRun !== "boolean") throw new Error("Expected dryRun to be a boolean");
  if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error("Expected a positive limit");
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) throw new Error("Expected positive concurrency");
  const repo = new ContentEmbeddingsRepo();
  const batchSize = kind === "post" ? 64 : 256;
  const total = {documents: 0, chunks: 0, characters: 0, reused: 0, written: 0, tokens: 0, lastId: afterId};
  while (total.documents < limit) {
    const size = Math.min(batchSize * concurrency, limit - total.documents);
    const sources = await repo.pending(kind, contentEmbeddingModel, {after: total.lastId, limit: size});
    if (!sources.length) break;
    const pending = [];
    for (const group of chunk(sources, batchSize)) pending.push(processSources(repo, kind, group, dryRun));
    const batches = await Promise.all(pending);
    for (const batch of batches) {
      total.documents += batch.documents;
      total.chunks += batch.chunks;
      total.characters += batch.characters;
      total.reused += batch.reused;
      total.written += batch.written;
      total.tokens += batch.tokens;
    }
    total.lastId = sources[sources.length - 1].id;
    if (!dryRun && limit === Infinity) {
      // eslint-disable-next-line no-console
      console.log("Content embeddings", kind, JSON.stringify(total));
    }
    if (sources.length < size) break;
  }
  return total;
}
