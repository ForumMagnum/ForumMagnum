import { randomId } from "@/lib/random";
import type { ITask } from "pg-promise";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddings/newSchema";
import ContentEmbeddings from "@/server/collections/contentEmbeddings/collection";
import AbstractRepo from "./AbstractRepo";
import {
  eligibleWriting, sourceTables, writingParams, writingQuery, type SearchableWriting, type WritingPopulation,
} from "./searchableWriting";

const searchTimeoutMs = 3000;

export interface EmbeddingReplacement {
  id: string
  revision: string
  hash: string
  vectors: number[][] | "reuse"
}

interface WritingIds {
  postIds: string[]
  commentIds: string[]
}

interface VectorMatch {
  ref: string
  revision: string
  chunk: number
  distance: number
}

export type EmbeddingSourceType = "post" | "comment";

export interface EmbeddingSource {
  id: string
  revision: string
  html: string | null
  previousHash: string | null
}

// A published comment's current text is on the comment itself. Its original draft
// revision can still be marked as a draft after publication without an edit.
const indexTables = {
  // This is a primary-key lookup. LIMIT 1 keeps Postgres from estimating a
  // single match across all posts and checking every revision before paging.
  post: `${sourceTables.post} JOIN LATERAL (
    SELECT r.html FROM "Revisions" r
    WHERE r._id = p.contents_latest AND r."documentId" = p._id
      AND r."collectionName" = 'Posts' AND r."fieldName" = 'contents' AND r.draft IS NOT TRUE
    LIMIT 1
  ) r ON TRUE`,
  comment: sourceTables.comment,
};

function nearestInPrefix(input: WritingPopulation) {
  const population = writingQuery(input, "neighbors");
  const kind = input.types[0] === "posts" ? "post" : "comment";
  const restrictType = input.types.length === 1 ? `WHERE e."sourceRef" LIKE '${kind}:%'` : "";
  return `
    WITH chunks AS (
      SELECT e."sourceRef" AS ref, e.chunk, e.embedding <=> $(vector)::vector AS distance
      FROM "ContentEmbeddings" e ${restrictType}
      ORDER BY distance LIMIT $(chunkLimit)
    ), best AS (
      SELECT DISTINCT ON (ref) * FROM chunks
      ORDER BY ref, distance, chunk
    )
    SELECT x.*, s."revisionId" AS revision FROM (SELECT * FROM best ORDER BY distance, ref) x
    JOIN "ContentEmbeddingSources" s ON s."sourceRef" = x.ref AND s.model = $(model)
    JOIN LATERAL (${population} LIMIT 1) d ON d.ref = x.ref AND d.revision = s."revisionId"
    ORDER BY x.distance, x.ref LIMIT $(limit)
  `;
}

function nearestSources(input: WritingPopulation) {
  return `
    WITH eligible AS (${writingQuery(input, "all")}), best AS (
      SELECT DISTINCT ON (d.ref) d.ref, d.revision, e.chunk, e.embedding <=> $(vector)::vector AS distance
      FROM eligible d
      JOIN "ContentEmbeddingSources" s ON s."sourceRef" = d.ref AND s."revisionId" = d.revision AND s.model = $(model)
      JOIN "ContentEmbeddings" e ON e."sourceRef" = d.ref
      ORDER BY d.ref, distance, e.chunk
    )
    SELECT * FROM best ORDER BY distance, ref LIMIT $(limit)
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

async function replaceCurrent(kind: EmbeddingSourceType, model: string, documents: EmbeddingReplacement[], tx: ITask<{}>) {
  const alias = kind === "post" ? "p" : "c";
  const current = await tx.any<{id: string}>(`
    SELECT ${alias}._id AS id FROM ${indexTables[kind]}
    JOIN unnest($(ids)::text[], $(revisions)::text[]) AS batch(id, revision)
      ON ${alias}._id = batch.id AND ${alias}.contents_latest = batch.revision
    WHERE ${eligibleWriting[kind]}
    ORDER BY ${alias}._id FOR UPDATE OF ${alias}
  `, {ids: documents.map(doc => doc.id), revisions: documents.map(doc => doc.revision)});
  const ids = new Set(current.map(row => row.id));
  const sources = [];
  const chunks = [];
  let reused = 0;
  for (const doc of documents) {
    if (!ids.has(doc.id)) continue;
    const ref = `${kind}:${doc.id}`;
    if (doc.vectors === "reuse") {
      const updated = await tx.result(`
        UPDATE "ContentEmbeddingSources" SET "revisionId" = $(revision)
        WHERE "sourceRef" = $(ref) AND model = $(model) AND "inputHash" = $(hash)
      `, {ref, model, revision: doc.revision, hash: doc.hash});
      reused += updated.rowCount;
      continue;
    }
    sources.push({ref, hash: doc.hash, revision: doc.revision});
    // Identical neighbors can swamp an HNSW scan. Keep the first original chunk number for snippets.
    const seen = new Set<string>();
    for (const [chunk, vector] of doc.vectors.entries()) {
      const value = vectorValue(vector);
      if (seen.has(value)) continue;
      seen.add(value);
      chunks.push({ref, chunk, value});
    }
  }
  if (sources.length) {
    const refs = sources.map(source => source.ref);
    await tx.none(`
      INSERT INTO "ContentEmbeddingSources" (_id, "sourceRef", "revisionId", model, "inputHash")
      SELECT id, ref, revision, $(model), hash
      FROM unnest($(ids)::text[], $(refs)::text[], $(revisions)::text[], $(hashes)::text[]) AS s(id, ref, revision, hash)
      ON CONFLICT ("sourceRef") DO UPDATE SET
        "revisionId" = EXCLUDED."revisionId", model = EXCLUDED.model, "inputHash" = EXCLUDED."inputHash"
    `, {
      model, refs, ids: sources.map(() => randomId()),
      revisions: sources.map(source => source.revision), hashes: sources.map(source => source.hash),
    });
    await tx.none('DELETE FROM "ContentEmbeddings" WHERE "sourceRef" = ANY($(refs)::text[])', {refs});
  }
  if (chunks.length) {
    await tx.none(`
      INSERT INTO "ContentEmbeddings" (_id, "sourceRef", chunk, embedding)
      SELECT id, ref, chunk, value::vector
      FROM unnest($(ids)::text[], $(refs)::text[], $(chunks)::integer[], $(values)::text[]) AS v(id, ref, chunk, value)
    `, {
      ids: chunks.map(() => randomId()), refs: chunks.map(row => row.ref),
      chunks: chunks.map(row => row.chunk), values: chunks.map(row => row.value),
    });
  }
  return sources.length + reused;
}

async function findNearest(input: WritingPopulation, model: string, vector: number[], limit: number, tx: ITask<{}>) {
  const {publishedAfter, publishedBefore, tagIds, authorIds} = input.filters;
  const args = {...writingParams(input.filters), model, vector: vectorValue(vector), limit};
  const dateSpan = (publishedBefore ?? Date.now()) - (publishedAfter ?? 0);
  const selective = authorIds?.length || tagIds?.length || input.filters.af || dateSpan <= 90 * 86400000;
  await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: searchTimeoutMs});
  if (selective) return tx.any<VectorMatch>(nearestSources(input), args);

  const deadline = performance.now() + searchTimeoutMs;
  await tx.none(`
    SET LOCAL enable_seqscan = off;
    SET LOCAL hnsw.iterative_scan = strict_order;
    SET LOCAL hnsw.ef_search = 100;
  `);
  const sql = nearestInPrefix(input);
  const matches = await tx.any<VectorMatch>(sql, {...args, chunkLimit: 400});
  if (matches.length === limit) return matches;

  await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: Math.max(1, Math.floor(deadline - performance.now()))});
  return tx.any<VectorMatch>(sql, {...args, chunkLimit: 3200});
}

class ContentEmbeddingsRepo extends AbstractRepo<"ContentEmbeddings"> {
  constructor() {
    super(ContentEmbeddings);
  }

  async pending(kind: EmbeddingSourceType, model: string, scope: {ids: string[]} | {after: string, limit: number}) {
    const alias = kind === "post" ? "p" : "c";
    const contents = kind === "post" ? 'r.html' : "c.contents->>'html'";
    const filter = "ids" in scope ? `${alias}._id = ANY($(ids)::text[])` : `${alias}._id > $(after)`;
    return this.getRawDb().any<EmbeddingSource>(`
      SELECT ${alias}._id AS id, ${alias}.contents_latest AS revision, ${contents} AS html,
        CASE WHEN e.model = $(model) THEN e."inputHash" END AS "previousHash"
      FROM ${indexTables[kind]}
      LEFT JOIN "ContentEmbeddingSources" e ON e."sourceRef" = '${kind}:' || ${alias}._id
      WHERE ${eligibleWriting[kind]} AND ${filter}
        AND ${alias}.contents_latest IS NOT NULL
        AND (e."revisionId" IS DISTINCT FROM ${alias}.contents_latest OR e.model IS DISTINCT FROM $(model))
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async replace(kind: EmbeddingSourceType, model: string, documents: EmbeddingReplacement[]) {
    if (!documents.length) return 0;
    return this.getRawDb().tx(replaceCurrent.bind(null, kind, model, documents));
  }

  async getSearchableWriting(ids: WritingIds, filters: SearchFilterParams) {
    const types: WritingPopulation["types"] = [];
    if (ids.postIds.length) types.push("posts");
    if (ids.commentIds.length) types.push("comments");
    if (!types.length) return new Map<string, SearchableWriting>();
    const sql = writingQuery({types, filters}, "candidates");
    const rows = await this.getRawDb().any<SearchableWriting>(sql, {...ids, ...writingParams(filters)});
    return new Map(rows.map(row => [row.ref, row]));
  }

  async nearest(input: WritingPopulation, model: string, vector: number[], limit: number) {
    return this.getRawDb().tx(findNearest.bind(null, input, model, vector, limit));
  }
}

export default ContentEmbeddingsRepo;
