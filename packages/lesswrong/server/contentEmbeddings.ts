import { createHash } from "node:crypto";
import partition from "lodash/partition";
import sumBy from "lodash/sumBy";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { captureException } from "@/lib/sentryWrapper";
import ContentEmbeddingsRepo, { type PendingEmbeddingDocument } from "@/server/repos/ContentEmbeddingsRepo";
import type { EmbeddedCollectionName } from "@/server/repos/embeddedDocuments";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { embedDocuments, isVoyageUnavailable } from "@/server/voyage/contextualEmbeddings";

const maxChunkLength = 2000;
const minChunkLength = 1200;
const maxMissingDocumentsPerRun = 200;
const missingCommentsMaxAgeMs = 30 * 24 * 60 * 60 * 1000;

function getChunkEnd(text: string, start: number): number {
  const end = start + maxChunkLength;
  if (end >= text.length) return text.length;
  const lineBreak = text.lastIndexOf("\n", end);
  if (lineBreak > start + minChunkLength) return lineBreak;
  const space = text.lastIndexOf(" ", end);
  if (space > start + minChunkLength) return space;
  const splitsSurrogatePair = /[\uD800-\uDBFF]/.test(text.charAt(end - 1));
  return splitsSurrogatePair ? end - 1 : end;
}

export function embeddingChunks(html: string | null): string[] {
  const text = htmlToTextDefault(html ?? "");
  const chunks: string[] = [];
  for (let start = 0; start < text.length;) {
    const end = getChunkEnd(text, start);
    chunks.push(text.slice(start, end).trim());
    start = end;
  }
  return chunks.filter(Boolean);
}

function getTitledParts(title: string | null, chunks: string[]): string[] {
  if (!title) return chunks;
  return chunks.length ? chunks.map(chunk => `${title}\n\n${chunk}`) : [title];
}

function prepareDocument({title, html, contextTitle, contextHtml, previousHash, ...document}: PendingEmbeddingDocument) {
  const parts = getTitledParts(title, embeddingChunks(html));
  const contextText = [contextTitle, embeddingChunks(contextHtml)[0]].filter(Boolean).join("\n\n");
  const context = contextText ? [contextText] : [];
  const hash = createHash("sha256").update(JSON.stringify([context, parts])).digest("base64url");
  return {...document, hash, context, parts, isUnchanged: hash === previousHash};
}

export async function processEmbeddingDocuments(
  repo: ContentEmbeddingsRepo, collectionName: EmbeddedCollectionName, pendingDocuments: PendingEmbeddingDocument[], dryRun = false,
) {
  const documents = pendingDocuments.map(prepareDocument);
  const [unchanged, changed] = partition(documents, ({isUnchanged}) => isUnchanged);
  const totals = {
    documents: documents.length,
    unchanged: unchanged.length,
    chunks: sumBy(changed, ({parts}) => parts.length),
    characters: sumBy(changed, ({context, parts}) => sumBy([...context, ...parts], text => text.length)),
    tokens: 0,
  };
  if (dryRun) return totals;

  const {vectors, tokens} = await embedDocuments(changed);
  await repo.save(collectionName, {
    unchanged,
    changed: changed.map((document, i) => ({...document, vectors: vectors[i]})),
  });
  return {...totals, tokens};
}

const contentEmbeddingUpdatesEnabled = () => process.env.ENABLE_CONTENT_EMBEDDING_UPDATES === "true";

async function embedDocument(collectionName: EmbeddedCollectionName, id: string) {
  const repo = new ContentEmbeddingsRepo();
  const pendingDocuments = await repo.pending(collectionName, {ids: [id]});
  await processEmbeddingDocuments(repo, collectionName, pendingDocuments);
}

export function scheduleContentEmbeddingUpdate(collectionName: EmbeddedCollectionName, id: string) {
  if (contentEmbeddingUpdatesEnabled()) backgroundTask(embedDocument(collectionName, id));
}

interface FailedUpdate {
  id: string
  error: unknown
}

async function updateDocuments(
  repo: ContentEmbeddingsRepo, collectionName: EmbeddedCollectionName, documents: PendingEmbeddingDocument[],
): Promise<FailedUpdate[]> {
  const failures: FailedUpdate[] = [];
  for (const document of documents) {
    try {
      await processEmbeddingDocuments(repo, collectionName, [document]);
    } catch (error) {
      if (isVoyageUnavailable(error)) throw error;
      failures.push({id: document.id, error});
    }
  }
  return failures;
}

/** Goes past documents that fail, and only counts the ones that succeed, so that bad documents can't hold up the others */
async function updateMissingInCollection(collectionName: EmbeddedCollectionName, publishedAfter?: Date) {
  const repo = new ContentEmbeddingsRepo();
  const failures: FailedUpdate[] = [];
  let after = "";
  let updatedCount = 0;
  while (updatedCount < maxMissingDocumentsPerRun) {
    const pendingDocuments = await repo.pending(collectionName, {after, limit: maxMissingDocumentsPerRun, publishedAfter});
    if (!pendingDocuments.length) break;
    const newFailures = await updateDocuments(repo, collectionName, pendingDocuments);
    failures.push(...newFailures);
    updatedCount += pendingDocuments.length - newFailures.length;
    after = pendingDocuments[pendingDocuments.length - 1].id;
  }
  if (failures.length) {
    const ids = failures.map(({id}) => id).join(", ");
    throw new Error(`Failed to update the content embeddings of ${failures.length} ${collectionName}: ${ids}`, {cause: failures[0].error});
  }
}

async function reportFailure(update: Promise<void>) {
  try {
    await update;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("The hourly update of content embeddings failed", error);
    captureException(error);
  }
}

export async function updateMissingContentEmbeddings() {
  if (!contentEmbeddingUpdatesEnabled()) return;
  await reportFailure(updateMissingInCollection("Posts"));
  await reportFailure(updateMissingInCollection("Tags"));
  await reportFailure(updateMissingInCollection("Comments", new Date(Date.now() - missingCommentsMaxAgeMs)));
}
