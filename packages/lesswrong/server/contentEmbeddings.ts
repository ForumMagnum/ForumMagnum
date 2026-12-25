import { createHash } from "node:crypto";
import sumBy from "lodash/sumBy";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { captureException } from "@/lib/sentryWrapper";
import ContentEmbeddingsRepo, { type EmbeddingReplacement, type PendingEmbeddingDocument } from "@/server/repos/ContentEmbeddingsRepo";
import type { EmbeddedCollectionName } from "@/server/repos/embeddedDocuments";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { contentEmbeddingModel, embedDocuments } from "@/server/voyage/contextualEmbeddings";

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
  const changed = documents.filter(({isUnchanged}) => !isUnchanged);
  const totals = {
    documents: documents.length,
    unchanged: documents.length - changed.length,
    chunks: sumBy(changed, ({parts}) => parts.length),
    characters: sumBy(changed, ({context, parts}) => sumBy([...context, ...parts], text => text.length)),
    tokens: 0,
  };
  if (dryRun) return totals;

  const {vectors, tokens} = await embedDocuments(changed);
  const vectorsById = new Map(changed.map(({id}, i) => [id, vectors[i]]));
  const replacements = documents.map(({context, parts, isUnchanged, ...document}): EmbeddingReplacement => (
    {...document, vectors: vectorsById.get(document.id) ?? "reuse"}
  ));
  await repo.replace(collectionName, contentEmbeddingModel, replacements);
  return {...totals, tokens};
}

const contentEmbeddingUpdatesEnabled = () => process.env.ENABLE_CONTENT_EMBEDDING_UPDATES === "true";

async function embedDocument(collectionName: EmbeddedCollectionName, id: string) {
  const repo = new ContentEmbeddingsRepo();
  const pendingDocuments = await repo.pending(collectionName, contentEmbeddingModel, {ids: [id]});
  await processEmbeddingDocuments(repo, collectionName, pendingDocuments);
}

export function scheduleContentEmbeddingUpdate(collectionName: EmbeddedCollectionName, id: string) {
  if (contentEmbeddingUpdatesEnabled()) backgroundTask(embedDocument(collectionName, id));
}

async function tryUpdateDocument(
  repo: ContentEmbeddingsRepo, collectionName: EmbeddedCollectionName, document: PendingEmbeddingDocument,
): Promise<boolean> {
  try {
    await processEmbeddingDocuments(repo, collectionName, [document]);
    return true;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`Failed to update the content embeddings of ${collectionName} ${document.id}`, error);
    captureException(error);
    return false;
  }
}

/** Goes past documents that fail, and only counts the ones that succeed, so that bad documents can't hold up the others */
async function updateMissingInCollection(collectionName: EmbeddedCollectionName, publishedAfter?: Date) {
  const repo = new ContentEmbeddingsRepo();
  let after = "";
  let updatedCount = 0;
  while (updatedCount < maxMissingDocumentsPerRun) {
    const pendingDocuments = await repo.pending(collectionName, contentEmbeddingModel, {
      after, limit: maxMissingDocumentsPerRun, publishedAfter,
    });
    if (!pendingDocuments.length) return;
    for (const document of pendingDocuments) {
      if (await tryUpdateDocument(repo, collectionName, document)) updatedCount++;
    }
    after = pendingDocuments[pendingDocuments.length - 1].id;
  }
}

/** Embeds documents whose update failed or never ran */
export async function updateMissingContentEmbeddings() {
  if (!contentEmbeddingUpdatesEnabled()) return;
  await updateMissingInCollection("Posts");
  await updateMissingInCollection("Tags");
  // Checking every comment would read the whole table
  await updateMissingInCollection("Comments", new Date(Date.now() - missingCommentsMaxAgeMs));
}
