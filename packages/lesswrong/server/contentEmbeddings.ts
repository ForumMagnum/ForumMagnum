import { createHash } from "node:crypto";
import chunk from "lodash/chunk";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { VoyageAIError } from "voyageai";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddings/newSchema";
import { getVoyageClient } from "@/server/voyage/client";
import ContentEmbeddingsRepo, { checkedEmbedding, type EmbeddingSource, type EmbeddingSourceType } from "@/server/repos/ContentEmbeddingsRepo";
import { backgroundTask } from "@/server/utils/backgroundTask";

const contentEmbeddingModel = "voyage-context-4";

export function embeddingChunks(html: string | null | undefined) {
  // html-to-text would truncate larger inputs at its default limit.
  if (html && html.length > 16_777_216) throw new Error("Embedding source exceeds HTML conversion limit");
  const text = htmlToTextDefault(html ?? "");
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + 2000, text.length);
    if (end < text.length) {
      const paragraph = text.lastIndexOf("\n", end);
      const space = text.lastIndexOf(" ", end);
      if (paragraph > start + 1200) end = paragraph;
      else if (space > start + 1200) end = space;
      else if (/[\uD800-\uDBFF]/.test(text.charAt(end - 1))) end--;
    }
    const part = text.slice(start, end).trim();
    if (part) chunks.push(part);
    start = end;
  }
  return chunks;
}

function prepareSource(source: EmbeddingSource) {
  const parts = embeddingChunks(source.html);
  const hash = createHash("sha256").update(JSON.stringify(parts)).digest("base64url");
  return {id: source.id, revision: source.revision, hash, parts: hash === source.previousHash ? null : parts};
}

function inInputOrder<T extends {index?: number}>(items: T[] | undefined, count: number) {
  if (!Array.isArray(items) || items.length !== count) throw new Error("Unexpected Voyage result count");
  const byIndex = new Map(items.map(item => [item.index, item]));
  return Array.from({length: count}, (_, index) => {
    const item = byIndex.get(index);
    if (!item) throw new Error("Invalid Voyage result index");
    return item;
  });
}

interface EmbeddingBatch {
  vectors: number[][][]
  tokens: number
}

function isTokenLimit(error: unknown) {
  return error instanceof VoyageAIError && (error.statusCode === 400 || error.statusCode === 422) &&
    !/quota|rate limit|per minute|credits/i.test(error.message) &&
    /tokens|token limit|context length/i.test(error.message) && /exceed|limit|too (many|long)|maximum/i.test(error.message);
}

async function contextualEmbeddings(inputs: string[][], inputType: "query" | "document"): Promise<EmbeddingBatch> {
  const client = getVoyageClient();
  if (!client) throw new Error("Voyage client is not configured");
  try {
    const result = await client.contextualizedEmbed({
      inputs, inputType, model: contentEmbeddingModel,
      outputDimension: contentEmbeddingDimensions, outputDtype: "float",
    }, {
      timeoutInSeconds: inputType === "query" ? 5 : 30,
      maxRetries: 0,
    });
    if (result.model !== contentEmbeddingModel) throw new Error("Unexpected Voyage model");
    const vectors = inInputOrder(result.data, inputs.length).map((doc, i) =>
      inInputOrder(doc.data, inputs[i].length).map(item => checkedEmbedding(item.embedding))
    );
    return {vectors, tokens: result.usage?.totalTokens ?? 0};
  } catch (error) {
    if (!isTokenLimit(error) || inputType === "query") throw error;

    // Split between documents first. Only split a single rejected document
    // between contiguous chunks. Joining in order preserves snippet offsets.
    const oneDocument = inputs.length === 1;
    const middle = Math.floor((oneDocument ? inputs[0].length : inputs.length) / 2);
    if (!middle) throw error;
    const left = await contextualEmbeddings(oneDocument ? [inputs[0].slice(0, middle)] : inputs.slice(0, middle), inputType);
    const right = await contextualEmbeddings(oneDocument ? [inputs[0].slice(middle)] : inputs.slice(middle), inputType);
    const vectors = oneDocument ? [left.vectors[0].concat(right.vectors[0])] : left.vectors.concat(right.vectors);
    return {vectors, tokens: left.tokens + right.tokens};
  }
}

export async function embedSearchQuery(query: string) {
  const {vectors} = await contextualEmbeddings([[query]], "query");
  return {model: contentEmbeddingModel, embeddings: vectors[0][0]};
}

// Pre-chunked requests have a 32k token budget. Pack small documents by
// conservative UTF-8 size, leaving room for prompts. Send larger documents
// alone so Voyage can enforce its actual tokenizer limit before we split.
// https://docs.voyageai.com/docs/contextualized-chunk-embeddings
function* documentBatches(documents: string[][]) {
  let batch: string[][] = [];
  let bytes = 0;
  for (const parts of documents) {
    const size = parts.reduce((sum, part) => sum + Buffer.byteLength(part) + 4, 32);
    if (batch.length && bytes + size > 30_000) {
      yield batch;
      batch = [];
      bytes = 0;
    }
    batch.push(parts);
    bytes += size;
  }
  if (batch.length) yield batch;
}

async function processSources(repo: ContentEmbeddingsRepo, kind: EmbeddingSourceType, sources: EmbeddingSource[], dryRun: boolean) {
  const documents = sources.map(prepareSource);
  const inputs = documents.flatMap(doc => doc.parts?.length ? [doc.parts] : []);
  const parts = inputs.flat();
  const totals = {
    documents: documents.length, chunks: parts.length,
    characters: parts.reduce((n, text) => n + text.length, 0),
    reused: documents.filter(doc => doc.parts === null).length, written: 0, tokens: 0,
  };
  if (dryRun) return totals;

  const vectors: number[][][] = [];
  for (const batch of documentBatches(inputs)) {
    const result = await contextualEmbeddings(batch, "document");
    totals.tokens += result.tokens;
    vectors.push(...result.vectors);
  }
  let offset = 0;
  const replacements = [];
  for (const {id, revision, hash, parts} of documents) {
    const replacement: number[][] | "reuse" = !parts ? "reuse" : parts.length ? vectors[offset++] : [];
    replacements.push({id, revision, hash, vectors: replacement});
  }
  totals.written = await repo.replace(kind, contentEmbeddingModel, replacements);
  return totals;
}

export async function embedDocuments(kind: EmbeddingSourceType, ids: string[]) {
  const repo = new ContentEmbeddingsRepo();
  const sources = await repo.pending(kind, contentEmbeddingModel, {ids});
  return processSources(repo, kind, sources, false);
}

export function updateContentEmbeddings(kind: EmbeddingSourceType, docs: Array<Pick<DbPost | DbComment, "_id" | "draft">>) {
  if (process.env.ENABLE_CONTENT_EMBEDDING_UPDATES !== "true") return;
  const ids = docs.filter(doc => !doc.draft).map(doc => doc._id);
  if (ids.length) backgroundTask(embedDocuments(kind, ids));
}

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
    const batches = await Promise.all(chunk(sources, batchSize).map(group =>
      processSources(repo, kind, group, dryRun)
    ));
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
