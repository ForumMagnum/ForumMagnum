import { createHash } from "node:crypto";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { VoyageAIError } from "voyageai";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddingChunks/newSchema";
import { getVoyageClient } from "@/server/voyage/client";
import ContentEmbeddingsRepo, {
  checkedEmbedding, type EmbeddingReplacement, type PendingEmbeddingDocument,
} from "@/server/repos/ContentEmbeddingsRepo";
import type { EmbeddedCollectionName } from "@/server/repos/postAndCommentSearch";
import { captureException } from "@/lib/sentryWrapper";
import { backgroundTask } from "@/server/utils/backgroundTask";

export const contentEmbeddingModel = "voyage-context-4";
const maxMissingPostsPerRun = 200;

export function embeddingChunks(html: string | null | undefined) {
  if (html && html.length > 16_777_216) throw new Error("Embedding document exceeds HTML conversion limit");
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

function prepareDocument(doc: PendingEmbeddingDocument) {
  const {id, title, revisionId} = doc;
  const parts = embeddingChunks(doc.html).map(text => title ? `${title}\n\n${text}` : text);
  const hash = createHash("sha256").update(JSON.stringify(parts)).digest("base64url");
  return {id, title, revisionId, hash, parts: hash === doc.previousHash ? null : parts};
}

function inInputOrder<T extends {index?: number}>(items: T[] | undefined, count: number) {
  if (!Array.isArray(items) || items.length !== count) throw new Error("Unexpected Voyage result count");
  const byIndex = new Map(items.map(item => [item.index, item]));
  const ordered: T[] = [];
  for (let index = 0; index < count; index++) {
    const item = byIndex.get(index);
    if (!item) throw new Error("Invalid Voyage result index");
    ordered.push(item);
  }
  return ordered;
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
    const {rawResponse: result} = await client.contextualizedEmbed({
      inputs, inputType, model: contentEmbeddingModel,
      outputDimension: contentEmbeddingDimensions, outputDtype: "float",
    }, {
      timeoutInSeconds: inputType === "query" ? 5 : 30,
      maxRetries: 0,
    });
    if (result.model !== contentEmbeddingModel) throw new Error("Unexpected Voyage model");
    const vectors = [];
    for (const [i, doc] of inInputOrder(result.data, inputs.length).entries()) {
      vectors.push(inInputOrder(doc.data, inputs[i].length).map(item => checkedEmbedding(item.embedding)));
    }
    return {vectors, tokens: result.usage?.totalTokens ?? 0};
  } catch (error) {
    if (!isTokenLimit(error) || inputType === "query") throw error;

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

export async function processEmbeddingDocuments(
  repo: ContentEmbeddingsRepo, collectionName: EmbeddedCollectionName, pendingDocuments: PendingEmbeddingDocument[], dryRun: boolean,
) {
  const documents = pendingDocuments.map(prepareDocument);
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
  const replacements: EmbeddingReplacement[] = [];
  for (const {id, title, revisionId, hash, parts} of documents) {
    if (parts === null) {
      replacements.push({id, title, revisionId, hash, vectors: "reuse"});
    } else {
      replacements.push({id, title, revisionId, hash, vectors: parts.length ? vectors[offset++] : []});
    }
  }
  totals.written = await repo.replace(collectionName, contentEmbeddingModel, replacements);
  return totals;
}

async function embedDocuments(collectionName: EmbeddedCollectionName, ids: string[]) {
  const repo = new ContentEmbeddingsRepo();
  const pendingDocuments = await repo.pending(collectionName, contentEmbeddingModel, {ids});
  return processEmbeddingDocuments(repo, collectionName, pendingDocuments, false);
}

const contentEmbeddingUpdatesEnabled = () => process.env.ENABLE_CONTENT_EMBEDDING_UPDATES === "true";

export function scheduleContentEmbeddingUpdate(
  collectionName: EmbeddedCollectionName, docs: Array<Pick<DbPost | DbComment, "_id" | "draft">>,
) {
  if (!contentEmbeddingUpdatesEnabled()) return;
  const ids = docs.filter(doc => !doc.draft).map(doc => doc._id);
  if (ids.length) backgroundTask(embedDocuments(collectionName, ids));
}

/** Embeds posts whose update failed or never ran, one at a time so that one bad post can't hold up the others */
export async function updateMissingPostContentEmbeddings() {
  if (!contentEmbeddingUpdatesEnabled()) return;
  const repo = new ContentEmbeddingsRepo();
  const pendingPosts = await repo.pending("Posts", contentEmbeddingModel, {after: "", limit: maxMissingPostsPerRun});
  for (const post of pendingPosts) {
    try {
      await processEmbeddingDocuments(repo, "Posts", [post], false);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(`Failed to update the content embeddings of post ${post.id}`, error);
      captureException(error);
    }
  }
}
