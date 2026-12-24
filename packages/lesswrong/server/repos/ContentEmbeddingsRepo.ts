import { randomId } from "@/lib/random";
import type { ITask } from "pg-promise";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddingChunks/newSchema";
import ContentEmbeddingChunks from "@/server/collections/contentEmbeddingChunks/collection";
import AbstractRepo from "./AbstractRepo";
import {
  embeddedCollections, embeddedDocumentsQuery, searchFilterParams,
  type EmbeddedCollectionName, type EmbeddedDocumentSearchParams,
} from "./embeddedDocuments";

const searchTimeoutMs = 3000;

export interface EmbeddingReplacement {
  id: string
  version: string
  hash: string
  vectors: number[][] | "reuse"
}

interface VectorMatch {
  collectionName: EmbeddedCollectionName
  documentId: string
  chunk: number
  distance: number
}

type PendingDocumentsScope = {ids: string[]} | {after: string, limit: number, publishedAfter?: Date};

export interface PendingEmbeddingDocument {
  id: string
  title: string | null
  html: string | null
  contextTitle: string | null
  contextHtml: string | null
  version: string
  previousHash: string | null
}

function approximateVectorSearch(input: EmbeddedDocumentSearchParams) {
  const candidateQuery = embeddedDocumentsQuery(input, "neighbors");
  return `
    WITH chunks AS (
      SELECT e."collectionName", e."documentId", e.chunk, e.embedding <=> $(vector)::halfvec AS distance
      FROM "ContentEmbeddingChunks" e WHERE e."collectionName" = ANY($(collectionNames)::text[])
      ORDER BY distance LIMIT $(chunkLimit)
    ), best AS (
      SELECT DISTINCT ON ("collectionName", "documentId") * FROM chunks
      ORDER BY "collectionName", "documentId", distance, chunk
    )
    SELECT x.* FROM (SELECT * FROM best ORDER BY distance, "documentId") x
    JOIN "ContentEmbeddingDocuments" s
      ON s."collectionName" = x."collectionName" AND s."documentId" = x."documentId" AND s.model = $(model)
    JOIN LATERAL (${candidateQuery} LIMIT 1) d ON TRUE
    ORDER BY x.distance, x."documentId" LIMIT $(limit)
  `;
}

function exactVectorSearch(input: EmbeddedDocumentSearchParams) {
  return `
    WITH eligible AS (${embeddedDocumentsQuery(input, "all")}), best AS (
      SELECT DISTINCT ON (d."collectionName", d."documentId") d."collectionName", d."documentId", e.chunk,
        e.embedding <=> $(vector)::halfvec AS distance
      FROM eligible d
      JOIN "ContentEmbeddingDocuments" s
        ON s."collectionName" = d."collectionName" AND s."documentId" = d."documentId" AND s.model = $(model)
      JOIN "ContentEmbeddingChunks" e ON e."collectionName" = d."collectionName" AND e."documentId" = d."documentId"
      ORDER BY d."collectionName", d."documentId", distance, e.chunk
    )
    SELECT * FROM best ORDER BY distance, "documentId" LIMIT $(limit)
  `;
}

export function checkedEmbedding(vector: number[] | undefined) {
  if (!Array.isArray(vector) || vector.length !== contentEmbeddingDimensions || !vector.every(Number.isFinite) || !vector.some(Boolean)) {
    throw new Error("Invalid content embedding");
  }
  return vector;
}

function vectorValue(vector: number[]) {
  return JSON.stringify(checkedEmbedding(vector));
}

async function replaceCurrent(
  collectionName: EmbeddedCollectionName, model: string, documents: EmbeddingReplacement[], tx: ITask<{}>,
) {
  const {alias, tables, textJoins, version, eligible} = embeddedCollections[collectionName];
  const current = await tx.any<{id: string}>(`
    SELECT ${alias}._id AS id FROM ${tables} ${textJoins}
    JOIN unnest($(ids)::text[], $(versions)::text[]) AS batch(id, version)
      ON ${alias}._id = batch.id AND ${version} = batch.version
    WHERE ${eligible}
    ORDER BY ${alias}._id FOR UPDATE OF ${alias}
  `, {ids: documents.map(doc => doc.id), versions: documents.map(doc => doc.version)});
  const ids = new Set(current.map(row => row.id));
  const metadata: EmbeddingReplacement[] = [];
  const chunks = [];
  let reused = 0;
  for (const doc of documents) {
    if (!ids.has(doc.id)) continue;
    if (doc.vectors === "reuse") {
      const updated = await tx.result(`
        UPDATE "ContentEmbeddingDocuments" SET version = $(version)
        WHERE "collectionName" = $(collectionName) AND "documentId" = $(id) AND model = $(model) AND "inputHash" = $(hash)
      `, {collectionName, model, id: doc.id, version: doc.version, hash: doc.hash});
      reused += updated.rowCount;
      continue;
    }
    metadata.push(doc);
    // Identical neighbors can swamp an HNSW scan. Keep the first original chunk number for snippets.
    const seen = new Set<string>();
    for (const [chunk, vector] of doc.vectors.entries()) {
      const value = vectorValue(vector);
      if (seen.has(value)) continue;
      seen.add(value);
      chunks.push({documentId: doc.id, chunk, value});
    }
  }
  if (metadata.length) {
    const documentIds = metadata.map(doc => doc.id);
    await tx.none(`
      INSERT INTO "ContentEmbeddingDocuments" (_id, "collectionName", "documentId", version, model, "inputHash")
      SELECT id, $(collectionName), "documentId", version, $(model), hash
      FROM unnest($(ids)::text[], $(documentIds)::text[], $(versions)::text[], $(hashes)::text[])
        AS s(id, "documentId", version, hash)
      ON CONFLICT ("collectionName", "documentId") DO UPDATE SET
        version = EXCLUDED.version, model = EXCLUDED.model, "inputHash" = EXCLUDED."inputHash"
    `, {
      collectionName, model, documentIds, ids: metadata.map(() => randomId()),
      versions: metadata.map(doc => doc.version), hashes: metadata.map(doc => doc.hash),
    });
    await tx.none(`
      DELETE FROM "ContentEmbeddingChunks" WHERE "collectionName" = $(collectionName) AND "documentId" = ANY($(documentIds)::text[])
    `, {collectionName, documentIds});
  }
  if (chunks.length) {
    await tx.none(`
      INSERT INTO "ContentEmbeddingChunks" (_id, "collectionName", "documentId", chunk, embedding)
      SELECT id, $(collectionName), "documentId", chunk, value::halfvec
      FROM unnest($(ids)::text[], $(documentIds)::text[], $(chunks)::integer[], $(values)::text[])
        AS v(id, "documentId", chunk, value)
    `, {
      collectionName, ids: chunks.map(() => randomId()), documentIds: chunks.map(row => row.documentId),
      chunks: chunks.map(row => row.chunk), values: chunks.map(row => row.value),
    });
  }
  return metadata.length + reused;
}

async function findNearest(input: EmbeddedDocumentSearchParams, model: string, vector: number[], limit: number, tx: ITask<{}>) {
  const {collectionNames, filters} = input;
  const {publishedAfter, publishedBefore, tagIds, authorIds, af} = filters;
  const args = {...searchFilterParams(filters), collectionNames, model, vector: vectorValue(vector), limit};
  const dateSpan = (publishedBefore ?? Date.now()) - (publishedAfter ?? 0);
  const onlyWikiPages = collectionNames.every(name => name === "Tags");
  const selective = onlyWikiPages || authorIds?.length || tagIds?.length || af || dateSpan <= 90 * 86400000;
  await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: searchTimeoutMs});
  if (selective) return tx.any<VectorMatch>(exactVectorSearch(input), args);

  const deadline = performance.now() + searchTimeoutMs;
  await tx.none(`
    SET LOCAL enable_seqscan = off;
    SET LOCAL hnsw.iterative_scan = strict_order;
    SET LOCAL hnsw.ef_search = 100;
  `);
  const sql = approximateVectorSearch(input);
  const matches = await tx.any<VectorMatch>(sql, {...args, chunkLimit: 400});
  if (matches.length === limit) return matches;

  const remainingMs = Math.max(1, Math.floor(deadline - performance.now()));
  try {
    // In a savepoint, since a timeout would otherwise abort the transaction
    return await tx.tx(async savepoint => {
      await savepoint.none("SET LOCAL statement_timeout = $(remainingMs)", {remainingMs});
      return await savepoint.any<VectorMatch>(sql, {...args, chunkLimit: 3200});
    });
  } catch (error) {
    if (!matches.length) throw error;
    return matches;
  }
}

class ContentEmbeddingsRepo extends AbstractRepo<"ContentEmbeddingChunks"> {
  constructor() {
    super(ContentEmbeddingChunks);
  }

  async pending(collectionName: EmbeddedCollectionName, model: string, scope: PendingDocumentsScope) {
    const {alias, tables, textJoins, title, html, contextTitle, contextHtml, version, eligible, publishedAt} = embeddedCollections[collectionName];
    const filters = ["ids" in scope ? `${alias}._id = ANY($(ids)::text[])` : `${alias}._id > $(after)`];
    if ("publishedAfter" in scope && scope.publishedAfter) filters.push(`${publishedAt} > $(publishedAfter)`);
    return this.getRawDb().any<PendingEmbeddingDocument>(`
      SELECT ${alias}._id AS id, ${title} AS title, ${html} AS html, ${contextTitle} AS "contextTitle",
        ${contextHtml} AS "contextHtml", ${version} AS version,
        CASE WHEN e.model = $(model) THEN e."inputHash" END AS "previousHash"
      FROM ${tables} ${textJoins}
      LEFT JOIN "ContentEmbeddingDocuments" e ON e."collectionName" = '${collectionName}' AND e."documentId" = ${alias}._id
      WHERE ${eligible} AND ${filters.join(" AND ")} AND ${version} IS NOT NULL
        AND (e.version IS DISTINCT FROM ${version} OR e.model IS DISTINCT FROM $(model))
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async replace(collectionName: EmbeddedCollectionName, model: string, documents: EmbeddingReplacement[]) {
    if (!documents.length) return 0;
    return this.getRawDb().tx(replaceCurrent.bind(null, collectionName, model, documents));
  }

  async nearest(input: EmbeddedDocumentSearchParams, model: string, vector: number[], limit: number) {
    // Events have no embeddings
    if (input.filters.events === "only") return [];
    return this.getRawDb().tx(findNearest.bind(null, input, model, vector, limit));
  }
}

export default ContentEmbeddingsRepo;
