import uniq from "lodash/uniq";
import { randomId } from "@/lib/random";
import type { ITask } from "pg-promise";
import type { SearchExclusions, SearchFilterParams } from "@/lib/search/searchFilters";
import { contentEmbeddingDimensions, contentEmbeddingModel } from "@/lib/collections/contentEmbeddingChunks/newSchema";
import ContentEmbeddingChunks from "@/server/collections/contentEmbeddingChunks/collection";
import AbstractRepo from "./AbstractRepo";
import { recordPerfMetrics } from "./perfMetricWrapper";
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
  exclusions?: SearchExclusions
  includeNegativeKarma?: boolean
}

export interface PendingEmbeddingDocument extends EmbeddingFilterFields {
  id: string
  title: string | null
  html: string | null
  contextTitle: string | null
  contextHtml: string | null
  version: string
}

interface EmbeddedDocument extends EmbeddingFilterFields {
  id: string
  version: string
  vectors: number[][]
}

interface VectorMatch {
  collectionName: EmbeddedCollectionName
  documentId: string
  chunk: number
  distance: number
}

type PendingDocumentsScope = {ids: string[]} | {after: string, limit: number, publishedAfter?: Date};

const creditableAuthors = (authorIds: string) => `
  SELECT u._id FROM "Users" u
  WHERE u._id = ANY(${authorIds}::text[]) AND ${getUndeletedUserSelector("u")} AND u."deleteContent" IS NOT TRUE
`;

const coauthoredPosts = (authorIds: string) => `
  SELECT p._id FROM "Posts" p JOIN "Users" u ON u._id = ANY(p."coauthorUserIds")
  WHERE u._id IN (${creditableAuthors(authorIds)})
`;

const documentsHidingAuthors = (authorIds: string) => `
  SELECT p._id FROM "Posts" p WHERE NOT (${getAuthorShownSelector("p")})
  UNION ALL
  SELECT c._id FROM "Comments" c WHERE c."userId" = ANY(${authorIds}::text[]) AND NOT (${getAuthorShownSelector("c")})
`;

const taggedPosts = (tagIds: string, requiredTagCount: string) => `
  SELECT p._id FROM "Posts" p CROSS JOIN unnest(${tagIds}::text[]) AS tag(id)
  WHERE ${postHasTagExpression("tag.id", "p")}
  GROUP BY p._id HAVING count(*) >= ${requiredTagCount}
`;

/** Includes documents that hide their author */
const isByAuthors = (authorIds: string) => `(
  e."userId" IN (${creditableAuthors(authorIds)})
  OR (e."collectionName" = 'Posts' AND e."documentId" IN (${coauthoredPosts(authorIds)}))
)`;

const hasTags = (tagIds: string, requiredTagCount: string) => `(
  e."postId" IN (${taggedPosts(tagIds, requiredTagCount)})
  OR (${requiredTagCount} = 1 AND e."tagId" = ANY(${tagIds}::text[]))
)`;

function getChunkFilters({af, authorIds, tagIds, publishedAfter, publishedBefore}: SearchFilterParams): string[] {
  return [
    `e."collectionName" = ANY($(collectionNames)::text[])`,
    ...(af ? [`e.af AND (e."postId" IS NULL OR e."postId" IN (SELECT p._id FROM "Posts" p WHERE p.af))`] : []),
    ...(publishedAfter !== undefined ? [`e."postedAt" >= $(publishedAfter)`] : []),
    ...(publishedBefore !== undefined ? [`e."postedAt" <= $(publishedBefore)`] : []),
    ...(authorIds?.length ? [isByAuthors("$(authorIds)")] : []),
    ...(tagIds?.length ? [hasTags("$(tagIds)", "$(requiredTagCount)")] : []),
  ];
}

function getExclusionFilters({authorIds, tagIds, postIds, commentIds}: SearchExclusions): string[] {
  const excluded = [
    ...(authorIds.length ? [`${isByAuthors("$(excludedAuthorIds)")}
      AND e."documentId" NOT IN (${documentsHidingAuthors("$(excludedAuthorIds)")})`] : []),
    ...(tagIds.length ? [hasTags("$(excludedTagIds)", "1")] : []),
    ...(postIds.length ? ['e."postId" = ANY($(excludedPostIds)::text[])'] : []),
    ...(commentIds.length ? ['e."documentId" = ANY($(excludedCommentIds)::text[])'] : []),
  ];
  // NOT would also leave out chunks where this is null, like those of comments on wikitags, which have no post
  return excluded.map(condition => `(${condition}) IS NOT TRUE`);
}

function getEligibleDocumentQuery(
  collectionName: EmbeddedCollectionName, {filters, includeNegativeKarma}: EmbeddedDocumentSearchParams,
): string {
  const {alias, tables, eligible, authorShown} = embeddedCollections[collectionName];
  const conditions = [
    `x."collectionName" = '${collectionName}'`,
    `${alias}._id = x."documentId"`,
    eligible,
    ...(filters.authorIds?.length ? [authorShown] : []),
    ...(collectionName === "Posts" && !includeNegativeKarma ? ['p."baseScore" >= 0'] : []),
  ];
  return `SELECT 1 FROM ${tables} WHERE ${conditions.join(" AND ")}`;
}

function checkedEmbedding(vector: number[] | undefined) {
  if (!Array.isArray(vector) || vector.length !== contentEmbeddingDimensions || !vector.every(Number.isFinite) || !vector.some(Boolean)) {
    throw new Error("Invalid content embedding");
  }
  return vector;
}

const toBinary = (embedding: string) => `binary_quantize(${embedding})::bit(${contentEmbeddingDimensions})`;

async function getCurrentIds(collectionName: EmbeddedCollectionName, documents: EmbeddedDocument[], tx: ITask<{}>) {
  const collection = embeddedCollections[collectionName];
  const {alias, tables, textJoins} = collection;
  const current = await tx.any<{id: string}>(`
    -- ContentEmbeddingsRepo.getCurrentIds
    SELECT ${alias}._id AS id FROM ${tables} ${textJoins}
    JOIN json_to_recordset($(documents)::json) AS d(id text, version text) ON d.id = ${alias}._id
    WHERE d.version = ${getVersionSql(collection)}
  `, {documents: JSON.stringify(documents.map(({id, version}) => ({id, version})))});
  return new Set(current.map(({id}) => id));
}

async function saveVersions(collectionName: EmbeddedCollectionName, documents: EmbeddedDocument[], tx: ITask<{}>) {
  await tx.none(`
    -- ContentEmbeddingsRepo.saveVersions
    INSERT INTO "ContentEmbeddingDocuments" (_id, "collectionName", "documentId", version, model)
    SELECT d._id, $(collectionName), d.id, d.version, $(model)
    FROM json_to_recordset($(documents)::json) AS d(_id text, id text, version text)
    ON CONFLICT ("collectionName", "documentId") DO UPDATE SET version = EXCLUDED.version, model = EXCLUDED.model
  `, {
    collectionName, model: contentEmbeddingModel,
    documents: JSON.stringify(documents.map(({id, version}) => ({_id: randomId(), id, version}))),
  });
}

async function replaceChunks(collectionName: EmbeddedCollectionName, documents: EmbeddedDocument[], tx: ITask<{}>) {
  await tx.none(`
    -- ContentEmbeddingsRepo.replaceChunks
    DELETE FROM "ContentEmbeddingChunks" WHERE "collectionName" = $(collectionName) AND "documentId" = ANY($(ids)::text[])
  `, {collectionName, ids: documents.map(({id}) => id)});
  const chunks = documents.flatMap(({vectors, ...document}) => vectors.map((vector, chunk) => (
    {...document, _id: randomId(), chunk, embedding: checkedEmbedding(vector)}
  )));
  await tx.none(`
    -- ContentEmbeddingsRepo.replaceChunks
    INSERT INTO "ContentEmbeddingChunks" (
      _id, "collectionName", "documentId", chunk, embedding, "binaryEmbedding", "postId", "tagId", "userId", "postedAt", af
    )
    SELECT c._id, $(collectionName), c.id, c.chunk, v.embedding, ${toBinary("v.embedding")},
      c."postId", c."tagId", c."userId", c."postedAt", c.af
    FROM json_to_recordset($(chunks)::json) AS c(
      _id text, id text, chunk integer, embedding json,
      "postId" text, "tagId" text, "userId" text, "postedAt" timestamptz, af bool
    ) CROSS JOIN LATERAL (SELECT c.embedding::text::halfvec AS embedding) v
  `, {collectionName, chunks: JSON.stringify(chunks)});
}

async function saveDocuments(collectionName: EmbeddedCollectionName, documents: EmbeddedDocument[], tx: ITask<{}>) {
  const currentIds = await getCurrentIds(collectionName, documents, tx);
  const currentDocuments = documents.filter(({id}) => currentIds.has(id));
  await saveVersions(collectionName, currentDocuments, tx);
  await replaceChunks(collectionName, currentDocuments, tx);
}

class ContentEmbeddingsRepo extends AbstractRepo<"ContentEmbeddingChunks"> {
  constructor() {
    super(ContentEmbeddingChunks);
  }

  async pending(collectionName: EmbeddedCollectionName, scope: PendingDocumentsScope) {
    const collection = embeddedCollections[collectionName];
    const {alias, tables, textJoins, title, html, contextTitle, contextHtml, eligible, filterFields} = collection;
    const version = getVersionSql(collection);
    const filters = ["ids" in scope ? `${alias}._id = ANY($(ids)::text[])` : `${alias}._id > $(after)`];
    if ("publishedAfter" in scope && scope.publishedAfter) filters.push(`${filterFields.postedAt} > $(publishedAfter)`);
    return this.getRawDb().any<PendingEmbeddingDocument>(`
      -- ContentEmbeddingsRepo.pending
      SELECT ${alias}._id AS id, ${title} AS title, ${html} AS html, ${contextTitle} AS "contextTitle",
        ${contextHtml} AS "contextHtml", ${version} AS version,
        ${filterFields.postId} AS "postId", ${filterFields.tagId} AS "tagId", ${filterFields.userId} AS "userId",
        ${filterFields.postedAt} AS "postedAt", ${filterFields.af} AS af
      FROM ${tables} ${textJoins}
      LEFT JOIN "ContentEmbeddingDocuments" e ON e."collectionName" = '${collectionName}' AND e."documentId" = ${alias}._id
      WHERE ${eligible} AND ${filters.join(" AND ")}
        AND (e.version IS DISTINCT FROM ${version} OR e.model IS DISTINCT FROM $(model))
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model: contentEmbeddingModel, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async save(collectionName: EmbeddedCollectionName, documents: EmbeddedDocument[]) {
    await this.getRawDb().tx(tx => saveDocuments(collectionName, documents, tx));
  }

  async nearest(search: EmbeddedDocumentSearchParams, vector: number[], limit: number): Promise<VectorMatch[]> {
    const {collectionNames, filters, exclusions} = search;
    if (filters.events === "only") return [];
    const {authorIds, tagMatch, publishedAfter, publishedBefore} = filters;
    const tagIds = uniq(filters.tagIds);
    const chunkFilters = [...getChunkFilters(filters), ...(exclusions ? getExclusionFilters(exclusions) : [])];
    const eligibleDocument = collectionNames.map(name => getEligibleDocumentQuery(name, search)).join(" UNION ALL ");
    const query = `
      -- ContentEmbeddingsRepo.nearest
      WITH candidates AS MATERIALIZED (
        SELECT e."collectionName", e."documentId", e.chunk, e.embedding
        FROM "ContentEmbeddingChunks" e
        WHERE ${chunkFilters.join(" AND ")}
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
      collectionNames, model: contentEmbeddingModel, limit, candidateCount: limit * candidatesPerResult,
      vector: JSON.stringify(checkedEmbedding(vector)),
      authorIds, tagIds, requiredTagCount: tagMatch === "all" ? tagIds.length : 1,
      excludedAuthorIds: exclusions?.authorIds, excludedTagIds: exclusions?.tagIds,
      excludedPostIds: exclusions?.postIds, excludedCommentIds: exclusions?.commentIds,
      publishedAfter: publishedAfter === undefined ? null : new Date(publishedAfter),
      publishedBefore: publishedBefore === undefined ? null : new Date(publishedBefore),
    };
    return this.getRawDb().tx(async tx => {
      await tx.none("SET LOCAL statement_timeout = $(searchTimeoutMs)", {searchTimeoutMs});
      return await tx.any<VectorMatch>(query, queryArgs);
    });
  }
}

recordPerfMetrics(ContentEmbeddingsRepo);

export default ContentEmbeddingsRepo;
