import uniq from "lodash/uniq";
import { randomId } from "@/lib/random";
import type { ITask } from "pg-promise";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddingChunks/newSchema";
import ContentEmbeddingChunks from "@/server/collections/contentEmbeddingChunks/collection";
import AbstractRepo from "./AbstractRepo";
import {
  embeddedCollections, getVersionSql, type EmbeddedCollectionName, type EmbeddingFilterFields,
} from "./embeddedDocuments";
import { getAuthorShownSelector, getUndeletedUserSelector, postHasTagExpression } from "./helpers";

// On the whole site, this many finds 98-100% of the results that comparing every full embedding would
const candidatesPerResult = 25;
const searchTimeoutMs = 10_000;

export interface EmbeddedDocumentSearchParams {
  collectionNames: EmbeddedCollectionName[]
  filters: SearchFilterParams
  /** Posts with negative karma are left out unless this is set */
  includeNegativeKarma?: boolean
}

export interface PendingEmbeddingDocument extends EmbeddingFilterFields {
  id: string
  title: string | null
  html: string | null
  contextTitle: string | null
  contextHtml: string | null
  version: string
  previousHash: string | null
}

export interface EmbeddingReplacement extends EmbeddingFilterFields {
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

const requestedAuthors = `
  SELECT u._id FROM "Users" u
  WHERE u._id = ANY($(authorIds)::text[]) AND ${getUndeletedUserSelector("u")} AND u."deleteContent" IS NOT TRUE
`;

const coauthoredPosts = `
  SELECT p._id FROM "Posts" p JOIN "Users" u ON u._id = ANY(p."coauthorUserIds")
  WHERE u._id IN (${requestedAuthors}) AND ${getAuthorShownSelector("p")}
`;

const taggedPosts = `
  SELECT p._id FROM "Posts" p CROSS JOIN unnest($(tagIds)::text[]) AS tag(id)
  WHERE ${postHasTagExpression("tag.id", "p")}
  GROUP BY p._id HAVING count(*) >= $(requiredTagCount)
`;

function getChunkFilters({af, authorIds, tagIds, publishedAfter, publishedBefore}: SearchFilterParams): string[] {
  return [
    `e."collectionName" = ANY($(collectionNames)::text[])`,
    ...(af ? [`e.af AND (e."postId" IS NULL OR e."postId" IN (SELECT p._id FROM "Posts" p WHERE p.af))`] : []),
    ...(publishedAfter !== undefined ? [`e."postedAt" >= $(publishedAfter)`] : []),
    ...(publishedBefore !== undefined ? [`e."postedAt" <= $(publishedBefore)`] : []),
    ...(authorIds?.length ? [`(
      e."userId" IN (${requestedAuthors})
      OR (e."collectionName" = 'Posts' AND e."documentId" IN (${coauthoredPosts}))
    )`] : []),
    ...(tagIds?.length ? [`(
      e."postId" IN (${taggedPosts})
      OR ($(requiredTagCount) = 1 AND e."tagId" = ANY($(tagIds)::text[]))
    )`] : []),
  ];
}

function getEligibleDocumentQuery(collectionName: EmbeddedCollectionName, includeNegativeKarma: boolean): string {
  const {alias, tables, eligible} = embeddedCollections[collectionName];
  const hasEnoughKarma = collectionName === "Posts" && !includeNegativeKarma ? `p."baseScore" >= 0` : "TRUE";
  return `
    SELECT 1 FROM ${tables}
    WHERE x."collectionName" = '${collectionName}' AND ${alias}._id = x."documentId" AND ${eligible} AND ${hasEnoughKarma}
  `;
}

function checkedEmbedding(vector: number[] | undefined) {
  if (!Array.isArray(vector) || vector.length !== contentEmbeddingDimensions || !vector.every(Number.isFinite) || !vector.some(Boolean)) {
    throw new Error("Invalid content embedding");
  }
  return vector;
}

const toBinary = (embedding: string) => `binary_quantize(${embedding})::bit(${contentEmbeddingDimensions})`;

/** Leaves out documents that have changed since they were read, so that an older version can't replace a newer one */
async function getCurrentDocuments(collectionName: EmbeddedCollectionName, documents: EmbeddingReplacement[], tx: ITask<{}>) {
  const collection = embeddedCollections[collectionName];
  const {alias, tables, textJoins} = collection;
  const versions = await tx.any<{id: string, version: string}>(`
    -- ContentEmbeddingsRepo.getCurrentDocuments
    SELECT ${alias}._id AS id, ${getVersionSql(collection)} AS version
    FROM ${tables} ${textJoins}
    WHERE ${alias}._id = ANY($(ids)::text[])
  `, {ids: documents.map(({id}) => id)});
  const versionsById = new Map(versions.map(({id, version}) => [id, version]));
  return documents.filter(({id, version}) => versionsById.get(id) === version);
}

async function replaceDocuments(
  collectionName: EmbeddedCollectionName, model: string, replacements: EmbeddingReplacement[], tx: ITask<{}>,
) {
  const documents = await getCurrentDocuments(collectionName, replacements, tx);
  const rows = documents.map(({vectors, ...document}) => ({...document, _id: randomId(), reuse: vectors === "reuse"}));
  const chunks = documents.flatMap(({vectors, ...document}) => vectors === "reuse" ? [] : vectors.map((vector, chunk) => (
    {...document, _id: randomId(), chunk, embedding: checkedEmbedding(vector)}
  )));
  const args = {collectionName, model, rows: JSON.stringify(rows), chunks: JSON.stringify(chunks)};

  await tx.none(`
    -- ContentEmbeddingsRepo.replaceDocuments
    INSERT INTO "ContentEmbeddingDocuments" (_id, "collectionName", "documentId", version, model, "inputHash")
    SELECT d._id, $(collectionName), d.id, d.version, $(model), d.hash
    FROM json_to_recordset($(rows)::json) AS d(_id text, id text, version text, hash text)
    ON CONFLICT ("collectionName", "documentId") DO UPDATE SET
      version = EXCLUDED.version, model = EXCLUDED.model, "inputHash" = EXCLUDED."inputHash"
  `, args);
  await tx.none(`
    -- ContentEmbeddingsRepo.replaceDocuments
    UPDATE "ContentEmbeddingChunks" e
    SET "postId" = d."postId", "tagId" = d."tagId", "userId" = d."userId", "postedAt" = d."postedAt", af = d.af
    FROM json_to_recordset($(rows)::json)
      AS d(id text, reuse bool, "postId" text, "tagId" text, "userId" text, "postedAt" timestamptz, af bool)
    WHERE d.reuse AND e."collectionName" = $(collectionName) AND e."documentId" = d.id
  `, args);
  await tx.none(`
    -- ContentEmbeddingsRepo.replaceDocuments
    DELETE FROM "ContentEmbeddingChunks" e USING json_to_recordset($(rows)::json) AS d(id text, reuse bool)
    WHERE NOT d.reuse AND e."collectionName" = $(collectionName) AND e."documentId" = d.id
  `, args);
  await tx.none(`
    -- ContentEmbeddingsRepo.replaceDocuments
    INSERT INTO "ContentEmbeddingChunks" (
      _id, "collectionName", "documentId", chunk, embedding, "binaryEmbedding", "postId", "tagId", "userId", "postedAt", af
    )
    SELECT c._id, $(collectionName), c.id, c.chunk, v.embedding, ${toBinary("v.embedding")},
      c."postId", c."tagId", c."userId", c."postedAt", c.af
    FROM json_to_recordset($(chunks)::json) AS c(
      _id text, id text, chunk integer, embedding json,
      "postId" text, "tagId" text, "userId" text, "postedAt" timestamptz, af bool
    ) CROSS JOIN LATERAL (SELECT c.embedding::text::halfvec AS embedding) v
  `, args);
}

class ContentEmbeddingsRepo extends AbstractRepo<"ContentEmbeddingChunks"> {
  constructor() {
    super(ContentEmbeddingChunks);
  }

  async pending(collectionName: EmbeddedCollectionName, model: string, scope: PendingDocumentsScope) {
    const collection = embeddedCollections[collectionName];
    const {alias, tables, textJoins, title, html, contextTitle, contextHtml, eligible, filterFields} = collection;
    const version = getVersionSql(collection);
    const filters = ["ids" in scope ? `${alias}._id = ANY($(ids)::text[])` : `${alias}._id > $(after)`];
    if ("publishedAfter" in scope && scope.publishedAfter) filters.push(`${filterFields.postedAt} > $(publishedAfter)`);
    return this.getRawDb().any<PendingEmbeddingDocument>(`
      -- ContentEmbeddingsRepo.pending
      SELECT ${alias}._id AS id, ${title} AS title, ${html} AS html, ${contextTitle} AS "contextTitle",
        ${contextHtml} AS "contextHtml", ${version} AS version,
        CASE WHEN e.model = $(model) THEN e."inputHash" END AS "previousHash",
        ${filterFields.postId} AS "postId", ${filterFields.tagId} AS "tagId", ${filterFields.userId} AS "userId",
        ${filterFields.postedAt} AS "postedAt", ${filterFields.af} AS af
      FROM ${tables} ${textJoins}
      LEFT JOIN "ContentEmbeddingDocuments" e ON e."collectionName" = '${collectionName}' AND e."documentId" = ${alias}._id
      WHERE ${eligible} AND ${filters.join(" AND ")}
        AND (e.version IS DISTINCT FROM ${version} OR e.model IS DISTINCT FROM $(model))
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async replace(collectionName: EmbeddedCollectionName, model: string, documents: EmbeddingReplacement[]) {
    if (!documents.length) return;
    await this.getRawDb().tx(replaceDocuments.bind(null, collectionName, model, documents));
  }

  async nearest(search: EmbeddedDocumentSearchParams, model: string, vector: number[], limit: number): Promise<VectorMatch[]> {
    const {collectionNames, filters, includeNegativeKarma = false} = search;
    // Events have no embeddings
    if (filters.events === "only") return [];
    const {authorIds, tagMatch, publishedAfter, publishedBefore} = filters;
    const tagIds = uniq(filters.tagIds);
    const eligibleDocument = collectionNames
      .map(name => getEligibleDocumentQuery(name, includeNegativeKarma))
      .join(" UNION ALL ");
    const query = `
      -- ContentEmbeddingsRepo.nearest
      WITH candidates AS MATERIALIZED (
        SELECT e."collectionName", e."documentId", e.chunk, e.embedding
        FROM "ContentEmbeddingChunks" e
        WHERE ${getChunkFilters(filters).join(" AND ")}
        ORDER BY e."binaryEmbedding" <~> ${toBinary("$(vector)::halfvec")}
        LIMIT $(candidateCount)
      ), documents AS (
        SELECT DISTINCT ON ("collectionName", "documentId") "collectionName", "documentId", chunk,
          embedding <=> $(vector)::halfvec AS distance
        FROM candidates
        ORDER BY "collectionName", "documentId", distance, chunk
      )
      -- Sorted before the joins, so that they stop once there are enough documents
      SELECT x.* FROM (SELECT * FROM documents ORDER BY distance, "documentId") x
      JOIN "ContentEmbeddingDocuments" s
        ON s."collectionName" = x."collectionName" AND s."documentId" = x."documentId" AND s.model = $(model)
      JOIN LATERAL (${eligibleDocument} LIMIT 1) d ON TRUE
      ORDER BY x.distance, x."documentId"
      LIMIT $(limit)
    `;
    const queryArgs = {
      collectionNames, model, limit, candidateCount: limit * candidatesPerResult,
      vector: JSON.stringify(checkedEmbedding(vector)),
      authorIds, tagIds, requiredTagCount: tagMatch === "all" ? tagIds.length : 1,
      publishedAfter: publishedAfter === undefined ? null : new Date(publishedAfter),
      publishedBefore: publishedBefore === undefined ? null : new Date(publishedBefore),
    };
    return this.getRawDb().tx(async tx => {
      await tx.none("SET LOCAL statement_timeout = $(searchTimeoutMs)", {searchTimeoutMs});
      return await tx.any<VectorMatch>(query, queryArgs);
    });
  }
}

export default ContentEmbeddingsRepo;
