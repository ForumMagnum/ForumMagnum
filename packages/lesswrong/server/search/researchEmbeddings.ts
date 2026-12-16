import chunk from "lodash/chunk";
import { htmlToTextDefault } from "@/lib/htmlToText";
import { getEmbeddingsFromApi, VOYAGE_MODEL } from "@/server/voyage/client";
import { fingerprint } from "@/server/reading/cursor";
import ResearchEmbeddingsRepo, { type ResearchSource, type ResearchSourceType } from "@/server/repos/ResearchEmbeddingsRepo";
import { backgroundTask } from "@/server/utils/backgroundTask";
import type { PublicDocument, ReadingContext } from "@/server/reading/documents";
import { documentRevision } from "@/server/reading/references";

function embeddingChunks(text: string) {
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

async function sourceText(doc: PublicDocument, context: ReadingContext) {
  const revision = await documentRevision(doc, context);
  return revision?.html ? htmlToTextDefault(revision.html) : null;
}

export async function semanticExcerpt(doc: PublicDocument, part: number, context: ReadingContext) {
  const text = await sourceText(doc, context);
  if (!text) return;
  return embeddingChunks(text)[part]?.slice(0, 600);
}

function prepareSource(source: ResearchSource) {
  const parts = embeddingChunks(htmlToTextDefault(source.html ?? ""));
  const hash = fingerprint(parts);
  return {id: source.id, revision: source.revision, hash, parts: hash === source.previousHash ? null : parts};
}

async function embedParts(inputs: string[], backfill: boolean) {
  const vectors: number[][] = [];
  const options = backfill ? {timeoutInSeconds: 30, maxRetries: 2} : {timeoutInSeconds: 20, maxRetries: 0};
  for (const group of chunk(inputs, backfill ? 128 : 16)) {
    const {embeddings, model} = await getEmbeddingsFromApi(Object.fromEntries(group.entries()), "document", options);
    if (model !== VOYAGE_MODEL) throw new Error("Unexpected embedding model");
    for (const i of group.keys()) {
      if (!embeddings[i]) throw new Error("Missing vector in Voyage batch");
      vectors.push(embeddings[i]);
    }
  }
  return vectors;
}

async function processSources(repo: ResearchEmbeddingsRepo, kind: ResearchSourceType, sources: ResearchSource[], mode: "preview" | "backfill" | "update") {
  const documents = sources.map(prepareSource);
  const inputs = documents.flatMap(doc => doc.parts ?? []);
  const totals = {
    documents: documents.length, chunks: inputs.length,
    characters: inputs.reduce((n, text) => n + text.length, 0),
    reused: documents.filter(doc => doc.parts === null).length, written: 0,
  };
  if (mode === "preview") return totals;
  const vectors = await embedParts(inputs, mode === "backfill");
  let offset = 0;
  const replacements = [];
  for (const {id, revision, hash, parts} of documents) {
    const replacement: number[][] | "reuse" = parts ? vectors.slice(offset, offset + parts.length) : "reuse";
    offset += parts?.length ?? 0;
    replacements.push({id, revision, hash, vectors: replacement});
  }
  totals.written = await repo.replace(kind, VOYAGE_MODEL, replacements);
  return totals;
}

export async function indexResearchDocuments(kind: ResearchSourceType, ids: string[]) {
  const repo = new ResearchEmbeddingsRepo();
  const sources = await repo.pending(kind, VOYAGE_MODEL, {ids});
  return processSources(repo, kind, sources, "update");
}

export function updateResearchEmbeddings(kind: ResearchSourceType, docs: Array<Pick<DbPost | DbComment, "_id" | "draft">>) {
  if (process.env.ENABLE_RESEARCH_INDEXING !== "true") return;
  const ids = docs.filter(doc => !doc.draft).map(doc => doc._id);
  if (ids.length) backgroundTask(indexResearchDocuments(kind, ids));
}

export async function backfillResearchEmbeddings(kind: ResearchSourceType, {dryRun = true, limit = Infinity, concurrency = 1} = {}) {
  if (kind !== "post" && kind !== "comment") throw new Error("Choose post or comment");
  if (typeof dryRun !== "boolean") throw new Error("Expected dryRun to be a boolean");
  if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error("Expected a positive limit");
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) throw new Error("Expected positive concurrency");
  const repo = new ResearchEmbeddingsRepo();
  const batchSize = kind === "post" ? 64 : 256;
  const total = {documents: 0, chunks: 0, characters: 0, reused: 0, written: 0};
  let after = "";
  while (total.documents < limit) {
    const size = Math.min(batchSize * concurrency, limit - total.documents);
    const sources = await repo.pending(kind, VOYAGE_MODEL, {after, limit: size});
    if (!sources.length) break;
    const batches = await Promise.all(chunk(sources, batchSize).map(group =>
      processSources(repo, kind, group, dryRun ? "preview" : "backfill")
    ));
    for (const batch of batches) {
      total.documents += batch.documents;
      total.chunks += batch.chunks;
      total.characters += batch.characters;
      total.reused += batch.reused;
      total.written += batch.written;
    }
    if (!dryRun && limit === Infinity) {
      // eslint-disable-next-line no-console
      console.log("Research embeddings", kind, JSON.stringify(total));
    }
    if (sources.length < size) break;
    after = sources[sources.length - 1].id;
  }
  return total;
}
