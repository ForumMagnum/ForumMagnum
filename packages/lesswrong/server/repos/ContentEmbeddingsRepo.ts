import { randomId } from "@/lib/random";
import type { ITask } from "pg-promise";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddingChunks/newSchema";
import ContentEmbeddingChunks from "@/server/collections/contentEmbeddingChunks/collection";
import AbstractRepo from "./AbstractRepo";
import {
  documentTables, postAndCommentSearchQuery, searchEligibilityConditions, searchFilterParams,
  type PostAndCommentSearchParams, type SearchDocumentMetadata,
} from "./postAndCommentSearch";

const searchTimeoutMs = 3000;

export interface EmbeddingReplacement {
  id: string
  revisionId: string
  hash: string
  vectors: number[][] | "reuse"
}

interface PostAndCommentIds {
  postIds: string[]
  commentIds: string[]
}

interface VectorMatch {
  documentRef: string
  revisionId: string
  chunk: number
  distance: number
}

export type EmbeddingDocumentType = "post" | "comment";

export interface PendingEmbeddingDocument {
  id: string
  revisionId: string
  html: string | null
  previousHash: string | null
}

const indexTables = {
  // This is a primary-key lookup. LIMIT 1 keeps Postgres from estimating a
  // single match across all posts and checking every revision before paging.
  post: `${documentTables.post} JOIN LATERAL (
    SELECT r.html FROM "Revisions" r
    WHERE r._id = p.contents_latest AND r."documentId" = p._id
      AND r."collectionName" = 'Posts' AND r."fieldName" = 'contents' AND r.draft IS NOT TRUE
    LIMIT 1
  ) r ON TRUE`,
  comment: documentTables.comment,
};

function approximateVectorSearch(input: PostAndCommentSearchParams) {
  const candidateQuery = postAndCommentSearchQuery(input, "neighbors");
  const kind = input.types[0] === "posts" ? "post" : "comment";
  const restrictType = input.types.length === 1 ? `WHERE e."documentRef" LIKE '${kind}:%'` : "";
  return `
    WITH chunks AS (
      SELECT e."documentRef", e.chunk, e.embedding <=> $(vector)::vector AS distance
      FROM "ContentEmbeddingChunks" e ${restrictType}
      ORDER BY distance LIMIT $(chunkLimit)
    ), best AS (
      SELECT DISTINCT ON ("documentRef") * FROM chunks
      ORDER BY "documentRef", distance, chunk
    )
    SELECT x.*, s."revisionId" FROM (SELECT * FROM best ORDER BY distance, "documentRef") x
    JOIN "ContentEmbeddingDocuments" s ON s."documentRef" = x."documentRef" AND s.model = $(model)
    JOIN LATERAL (${candidateQuery} LIMIT 1) d ON d."documentRef" = x."documentRef" AND d."revisionId" = s."revisionId"
    ORDER BY x.distance, x."documentRef" LIMIT $(limit)
  `;
}

function exactVectorSearch(input: PostAndCommentSearchParams) {
  return `
    WITH eligible AS (${postAndCommentSearchQuery(input, "all")}), best AS (
      SELECT DISTINCT ON (d."documentRef") d."documentRef", d."revisionId", e.chunk, e.embedding <=> $(vector)::vector AS distance
      FROM eligible d
      JOIN "ContentEmbeddingDocuments" s ON s."documentRef" = d."documentRef" AND s."revisionId" = d."revisionId" AND s.model = $(model)
      JOIN "ContentEmbeddingChunks" e ON e."documentRef" = d."documentRef"
      ORDER BY d."documentRef", distance, e.chunk
    )
    SELECT * FROM best ORDER BY distance, "documentRef" LIMIT $(limit)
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

async function replaceCurrent(kind: EmbeddingDocumentType, model: string, documents: EmbeddingReplacement[], tx: ITask<{}>) {
  const alias = kind === "post" ? "p" : "c";
  const current = await tx.any<{id: string}>(`
    SELECT ${alias}._id AS id FROM ${indexTables[kind]}
    JOIN unnest($(ids)::text[], $(revisionIds)::text[]) AS batch(id, "revisionId")
      ON ${alias}._id = batch.id AND ${alias}.contents_latest = batch."revisionId"
    WHERE ${searchEligibilityConditions[kind]}
    ORDER BY ${alias}._id FOR UPDATE OF ${alias}
  `, {ids: documents.map(doc => doc.id), revisionIds: documents.map(doc => doc.revisionId)});
  const ids = new Set(current.map(row => row.id));
  const metadata = [];
  const chunks = [];
  let reused = 0;
  for (const doc of documents) {
    if (!ids.has(doc.id)) continue;
    const documentRef = `${kind}:${doc.id}`;
    if (doc.vectors === "reuse") {
      const updated = await tx.result(`
        UPDATE "ContentEmbeddingDocuments" SET "revisionId" = $(revisionId)
        WHERE "documentRef" = $(documentRef) AND model = $(model) AND "inputHash" = $(hash)
      `, {documentRef, model, revisionId: doc.revisionId, hash: doc.hash});
      reused += updated.rowCount;
      continue;
    }
    metadata.push({documentRef, hash: doc.hash, revisionId: doc.revisionId});
    // Identical neighbors can swamp an HNSW scan. Keep the first original chunk number for snippets.
    const seen = new Set<string>();
    for (const [chunk, vector] of doc.vectors.entries()) {
      const value = vectorValue(vector);
      if (seen.has(value)) continue;
      seen.add(value);
      chunks.push({documentRef, chunk, value});
    }
  }
  if (metadata.length) {
    const documentRefs = metadata.map(doc => doc.documentRef);
    await tx.none(`
      INSERT INTO "ContentEmbeddingDocuments" (_id, "documentRef", "revisionId", model, "inputHash")
      SELECT id, "documentRef", "revisionId", $(model), hash
      FROM unnest($(ids)::text[], $(documentRefs)::text[], $(revisionIds)::text[], $(hashes)::text[])
        AS s(id, "documentRef", "revisionId", hash)
      ON CONFLICT ("documentRef") DO UPDATE SET
        "revisionId" = EXCLUDED."revisionId", model = EXCLUDED.model, "inputHash" = EXCLUDED."inputHash"
    `, {
      model, documentRefs, ids: metadata.map(() => randomId()),
      revisionIds: metadata.map(doc => doc.revisionId), hashes: metadata.map(doc => doc.hash),
    });
    await tx.none('DELETE FROM "ContentEmbeddingChunks" WHERE "documentRef" = ANY($(documentRefs)::text[])', {documentRefs});
  }
  if (chunks.length) {
    await tx.none(`
      INSERT INTO "ContentEmbeddingChunks" (_id, "documentRef", chunk, embedding)
      SELECT id, "documentRef", chunk, value::vector
      FROM unnest($(ids)::text[], $(documentRefs)::text[], $(chunks)::integer[], $(values)::text[])
        AS v(id, "documentRef", chunk, value)
    `, {
      ids: chunks.map(() => randomId()), documentRefs: chunks.map(row => row.documentRef),
      chunks: chunks.map(row => row.chunk), values: chunks.map(row => row.value),
    });
  }
  return metadata.length + reused;
}

async function findNearest(input: PostAndCommentSearchParams, model: string, vector: number[], limit: number, tx: ITask<{}>) {
  const {publishedAfter, publishedBefore, tagIds, authorIds} = input.filters;
  const args = {...searchFilterParams(input.filters), model, vector: vectorValue(vector), limit};
  const dateSpan = (publishedBefore ?? Date.now()) - (publishedAfter ?? 0);
  const selective = authorIds?.length || tagIds?.length || input.filters.af || dateSpan <= 90 * 86400000;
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

  await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: Math.max(1, Math.floor(deadline - performance.now()))});
  return tx.any<VectorMatch>(sql, {...args, chunkLimit: 3200});
}

class ContentEmbeddingsRepo extends AbstractRepo<"ContentEmbeddingChunks"> {
  constructor() {
    super(ContentEmbeddingChunks);
  }

  async pending(kind: EmbeddingDocumentType, model: string, scope: {ids: string[]} | {after: string, limit: number}) {
    const alias = kind === "post" ? "p" : "c";
    const contents = kind === "post" ? 'r.html' : "c.contents->>'html'";
    const filter = "ids" in scope ? `${alias}._id = ANY($(ids)::text[])` : `${alias}._id > $(after)`;
    return this.getRawDb().any<PendingEmbeddingDocument>(`
      SELECT ${alias}._id AS id, ${alias}.contents_latest AS "revisionId", ${contents} AS html,
        CASE WHEN e.model = $(model) THEN e."inputHash" END AS "previousHash"
      FROM ${indexTables[kind]}
      LEFT JOIN "ContentEmbeddingDocuments" e ON e."documentRef" = '${kind}:' || ${alias}._id
      WHERE ${searchEligibilityConditions[kind]} AND ${filter}
        AND ${alias}.contents_latest IS NOT NULL
        AND (e."revisionId" IS DISTINCT FROM ${alias}.contents_latest OR e.model IS DISTINCT FROM $(model))
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async replace(kind: EmbeddingDocumentType, model: string, documents: EmbeddingReplacement[]) {
    if (!documents.length) return 0;
    return this.getRawDb().tx(replaceCurrent.bind(null, kind, model, documents));
  }

  async getSearchDocumentMetadata(ids: PostAndCommentIds, filters: SearchFilterParams) {
    const types: PostAndCommentSearchParams["types"] = [];
    if (ids.postIds.length) types.push("posts");
    if (ids.commentIds.length) types.push("comments");
    if (!types.length) return new Map<string, SearchDocumentMetadata>();
    const sql = postAndCommentSearchQuery({types, filters}, "candidates");
    const rows = await this.getRawDb().any<SearchDocumentMetadata>(sql, {...ids, ...searchFilterParams(filters)});
    return new Map(rows.map(row => [row.documentRef, row]));
  }

  async nearest(input: PostAndCommentSearchParams, model: string, vector: number[], limit: number) {
    return this.getRawDb().tx(findNearest.bind(null, input, model, vector, limit));
  }
}

export default ContentEmbeddingsRepo;
