import { randomId } from "@/lib/random";
import type { ITask } from "pg-promise";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddingChunks/newSchema";
import ContentEmbeddingChunks from "@/server/collections/contentEmbeddingChunks/collection";
import AbstractRepo from "./AbstractRepo";
import {
  documentTables, postAndCommentSearchQuery, searchEligibilityConditions, searchFilterParams,
  type EmbeddedCollectionName, type PostAndCommentSearchParams, type SearchDocumentMetadata,
} from "./postAndCommentSearch";

const searchTimeoutMs = 3000;

export interface EmbeddingReplacement {
  id: string
  title: string | null
  revisionId: string
  hash: string
  vectors: number[][] | "reuse"
}

interface PostAndCommentIds {
  postIds: string[]
  commentIds: string[]
}

interface VectorMatch {
  collectionName: EmbeddedCollectionName
  documentId: string
  /** The revision that was embedded, which can be older than the current one */
  revisionId: string
  chunk: number
  distance: number
}

export interface PendingEmbeddingDocument {
  id: string
  title: string | null
  revisionId: string
  html: string | null
  previousHash: string | null
}

const indexTables = {
  // This is a primary-key lookup. LIMIT 1 keeps Postgres from estimating a
  // single match across all posts and checking every revision before paging.
  Posts: `${documentTables.Posts} JOIN LATERAL (
    SELECT r.html FROM "Revisions" r
    WHERE r._id = p.contents_latest AND r."documentId" = p._id
      AND r."collectionName" = 'Posts' AND r."fieldName" = 'contents' AND r.draft IS NOT TRUE
    LIMIT 1
  ) r ON TRUE`,
  Comments: documentTables.Comments,
};

function approximateVectorSearch(input: PostAndCommentSearchParams) {
  const candidateQuery = postAndCommentSearchQuery(input, "neighbors");
  const restrictCollection = input.collectionNames.length === 1 ? `WHERE e."collectionName" = '${input.collectionNames[0]}'` : "";
  return `
    WITH chunks AS (
      SELECT e."collectionName", e."documentId", e.chunk, e.embedding <=> $(vector)::halfvec AS distance
      FROM "ContentEmbeddingChunks" e ${restrictCollection}
      ORDER BY distance LIMIT $(chunkLimit)
    ), best AS (
      SELECT DISTINCT ON ("collectionName", "documentId") * FROM chunks
      ORDER BY "collectionName", "documentId", distance, chunk
    )
    SELECT x.*, s."revisionId" FROM (SELECT * FROM best ORDER BY distance, "documentId") x
    JOIN "ContentEmbeddingDocuments" s
      ON s."collectionName" = x."collectionName" AND s."documentId" = x."documentId" AND s.model = $(model)
    JOIN LATERAL (${candidateQuery} LIMIT 1) d ON TRUE
    ORDER BY x.distance, x."documentId" LIMIT $(limit)
  `;
}

function exactVectorSearch(input: PostAndCommentSearchParams) {
  return `
    WITH eligible AS (${postAndCommentSearchQuery(input, "all")}), best AS (
      SELECT DISTINCT ON (d."collectionName", d."documentId") d."collectionName", d."documentId", s."revisionId", e.chunk,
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
  const alias = collectionName === "Posts" ? "p" : "c";
  const current = await tx.any<{id: string}>(`
    SELECT ${alias}._id AS id FROM ${indexTables[collectionName]}
    JOIN unnest($(ids)::text[], $(revisionIds)::text[]) AS batch(id, "revisionId")
      ON ${alias}._id = batch.id AND ${alias}.contents_latest = batch."revisionId"
    WHERE ${searchEligibilityConditions[collectionName]}
    ORDER BY ${alias}._id FOR UPDATE OF ${alias}
  `, {ids: documents.map(doc => doc.id), revisionIds: documents.map(doc => doc.revisionId)});
  const ids = new Set(current.map(row => row.id));
  const metadata: EmbeddingReplacement[] = [];
  const chunks = [];
  let reused = 0;
  for (const doc of documents) {
    if (!ids.has(doc.id)) continue;
    if (doc.vectors === "reuse") {
      const updated = await tx.result(`
        UPDATE "ContentEmbeddingDocuments" SET "revisionId" = $(revisionId), title = $(title)
        WHERE "collectionName" = $(collectionName) AND "documentId" = $(id) AND model = $(model) AND "inputHash" = $(hash)
      `, {collectionName, model, id: doc.id, title: doc.title, revisionId: doc.revisionId, hash: doc.hash});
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
      INSERT INTO "ContentEmbeddingDocuments" (_id, "collectionName", "documentId", title, "revisionId", model, "inputHash")
      SELECT id, $(collectionName), "documentId", title, "revisionId", $(model), hash
      FROM unnest($(ids)::text[], $(documentIds)::text[], $(titles)::text[], $(revisionIds)::text[], $(hashes)::text[])
        AS s(id, "documentId", title, "revisionId", hash)
      ON CONFLICT ("collectionName", "documentId") DO UPDATE SET
        title = EXCLUDED.title, "revisionId" = EXCLUDED."revisionId", model = EXCLUDED.model, "inputHash" = EXCLUDED."inputHash"
    `, {
      collectionName, model, documentIds, ids: metadata.map(() => randomId()), titles: metadata.map(doc => doc.title),
      revisionIds: metadata.map(doc => doc.revisionId), hashes: metadata.map(doc => doc.hash),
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

  async pending(collectionName: EmbeddedCollectionName, model: string, scope: {ids: string[]} | {after: string, limit: number}) {
    const isPost = collectionName === "Posts";
    const alias = isPost ? "p" : "c";
    const title = isPost ? "p.title" : "NULL";
    const contents = isPost ? 'r.html' : "c.contents->>'html'";
    const filter = "ids" in scope ? `${alias}._id = ANY($(ids)::text[])` : `${alias}._id > $(after)`;
    return this.getRawDb().any<PendingEmbeddingDocument>(`
      SELECT ${alias}._id AS id, ${title} AS title, ${alias}.contents_latest AS "revisionId", ${contents} AS html,
        CASE WHEN e.model = $(model) THEN e."inputHash" END AS "previousHash"
      FROM ${indexTables[collectionName]}
      LEFT JOIN "ContentEmbeddingDocuments" e ON e."collectionName" = '${collectionName}' AND e."documentId" = ${alias}._id
      WHERE ${searchEligibilityConditions[collectionName]} AND ${filter}
        AND ${alias}.contents_latest IS NOT NULL
        AND (e."revisionId" IS DISTINCT FROM ${alias}.contents_latest OR e.model IS DISTINCT FROM $(model)
          OR e.title IS DISTINCT FROM ${title})
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async replace(collectionName: EmbeddedCollectionName, model: string, documents: EmbeddingReplacement[]) {
    if (!documents.length) return 0;
    return this.getRawDb().tx(replaceCurrent.bind(null, collectionName, model, documents));
  }

  async getSearchDocumentMetadata(ids: PostAndCommentIds, filters: SearchFilterParams) {
    const collectionNames: EmbeddedCollectionName[] = [];
    if (ids.postIds.length) collectionNames.push("Posts");
    if (ids.commentIds.length) collectionNames.push("Comments");
    if (!collectionNames.length) return [];
    const sql = postAndCommentSearchQuery({collectionNames, filters, includeNegativeKarma: true}, "candidates");
    return this.getRawDb().any<SearchDocumentMetadata>(sql, {...ids, ...searchFilterParams(filters)});
  }

  async nearest(input: PostAndCommentSearchParams, model: string, vector: number[], limit: number) {
    return this.getRawDb().tx(findNearest.bind(null, input, model, vector, limit));
  }
}

export default ContentEmbeddingsRepo;
