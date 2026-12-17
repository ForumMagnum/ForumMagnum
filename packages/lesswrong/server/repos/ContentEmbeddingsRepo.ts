import { randomId } from "@/lib/random";
import type { SearchFilterParams } from "@/lib/search/searchFilters";
import { postStatuses } from "@/lib/collections/posts/constants";
import { contentEmbeddingDimensions } from "@/lib/collections/contentEmbeddings/newSchema";
import ContentEmbeddings from "@/server/collections/contentEmbeddings/collection";
import AbstractRepo from "./AbstractRepo";
import { getUndeletedUserSelector, getViewableTagsSelector, postHasTagSql } from "./helpers";

interface WritingPopulation {
  types: Array<"posts" | "comments">
  filters: SearchFilterParams
}

// Safety bound for database work, including any expansion of the candidate set.
const searchTimeoutMs = 3000;

interface EmbeddingReplacement {
  id: string
  revision: string
  hash: string
  vectors: number[][] | "reuse"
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

// Account deletion and author visibility do not remove published work.
// A content purge can still be in progress before the individual rows change.
const contentRetained = (source: "p" | "c") => `NOT EXISTS (
  SELECT 1 FROM "Users" u WHERE u._id = ${source}."userId" AND u."deleteContent" IS TRUE
)`;

const publicPost = `p.draft IS FALSE AND p."deletedDraft" IS NOT TRUE
  AND p.status = ${postStatuses.STATUS_APPROVED} AND p.rejected IS NOT TRUE
  AND p."authorIsUnreviewed" IS NOT TRUE AND ${contentRetained("p")} AND p."postedAt" <= NOW()
  AND p."isFuture" IS NOT TRUE AND p.unlisted IS NOT TRUE AND p."onlyVisibleToLoggedIn" IS NOT TRUE
  AND p."onlyVisibleToEstablishedAccounts" IS NOT TRUE AND p."hiddenRelatedQuestion" IS NOT TRUE`;

const sourceTables = {
  post: `"Posts" p`,
  comment: `"Comments" c LEFT JOIN "Posts" p ON p._id = c."postId"
    LEFT JOIN "Tags" t ON t._id = c."tagId"`,
};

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

const eligible = {
  post: `${publicPost} AND p.shortform IS NOT TRUE AND p."baseScore" >= 0`,
  comment: `c.draft IS FALSE AND c."postedAt" <= NOW() AND c.deleted IS NOT TRUE AND c."deletedPublic" IS NOT TRUE
    AND c.rejected IS NOT TRUE AND c.spam IS NOT TRUE AND c.retracted IS NOT TRUE
    AND c."authorIsUnreviewed" IS NOT TRUE AND ${contentRetained("c")} AND c."debateResponse" IS NOT TRUE
    AND (c."postId" IS NOT NULL OR c."tagId" IS NOT NULL)
    AND (c."postId" IS NULL OR (${publicPost}))
    AND (c."tagId" IS NULL OR (${getViewableTagsSelector("t")} AND t."isPlaceholderPage" IS NOT TRUE))`,
};

function populationQuery(type: "posts" | "comments", input: WritingPopulation, byRef = false) {
  const post = type === "posts";
  const source = post ? "p" : "c";
  const {af, authorIds, tagIds, publishedAfter, publishedBefore} = input.filters;
  const kind = post ? "post" : "comment";
  const clauses = [eligible[kind]];
  if (byRef) {
    clauses.push(`x.ref LIKE '${kind}:%' AND ${source}._id = split_part(x.ref, ':', 2)`);
  }
  if (af) clauses.push(`${source}.af`);
  if (publishedAfter !== undefined) clauses.push(`${source}."postedAt" >= $(after)`);
  if (publishedBefore !== undefined) clauses.push(`${source}."postedAt" <= $(before)`);
  if (authorIds?.length) {
    const creditedIds = `ARRAY(SELECT u._id::text FROM "Users" u WHERE u._id = ANY($(authorIds)::text[])
      AND ${getUndeletedUserSelector("u")} AND u."deleteContent" IS NOT TRUE)`;
    const primary = `${source}."userId" = ANY(${creditedIds})`;
    clauses.push(`${source}."hideAuthor" IS NOT TRUE`, post ? `(${primary} OR p."coauthorUserIds" && ${creditedIds})` : primary);
  }
  if (tagIds?.length) {
    // An array lets Postgres combine the postId and tagId indexes. IN (SELECT ...)
    // under this OR led to a sequential scan of every comment.
    const tagged = "ANY(ARRAY(SELECT _id FROM tagged_posts))";
    clauses.push(post ? `p._id = ${tagged}` : `((c."tagId" IS NULL AND c."postId" = ${tagged})
      OR c."tagId" = ANY($(directTagIds)::text[]))`);
  }
  return `SELECT '${kind}:' || ${source}._id AS ref, ${source}.contents_latest AS revision
    FROM ${sourceTables[kind]} WHERE ${clauses.join(" AND ")}`;
}

// Keep only the cosine operator in the inner ORDER BY for the HNSW index.
// Deduplicate chunks and break ties after retrieving approximate neighbors.
function nearestInPrefix(input: WritingPopulation) {
  const population = input.types.map(type => populationQuery(type, input, true)).join(" UNION ALL ");
  const kind = input.types[0] === "posts" ? "post" : "comment";
  const restrictType = input.types.length === 1 ? `AND e."sourceRef" LIKE '${kind}:%'` : "";
  return `
    WITH chunks AS (
      SELECT e."sourceRef" AS ref, e."revisionId" AS revision, e.chunk, e.embedding <=> $(vector)::vector AS distance
      FROM "ContentEmbeddings" e
      WHERE e.model = $(model) AND e.embedding IS NOT NULL ${restrictType}
      ORDER BY distance LIMIT $(chunkLimit)
    ), best AS (
      SELECT DISTINCT ON (ref, revision) * FROM chunks
      ORDER BY ref, revision, distance, chunk
    )
    SELECT x.* FROM (SELECT * FROM best ORDER BY distance, ref) x
    JOIN LATERAL (${population} LIMIT 1) d ON d.ref = x.ref AND d.revision = x.revision
    ORDER BY x.distance, x.ref LIMIT $(limit)
  `;
}

function nearestSources(input: WritingPopulation) {
  const population = input.types.map(type => populationQuery(type, input)).join(" UNION ALL ");
  const {tagIds, tagMatch} = input.filters;
  // Compute membership once per post, even for a discussion with thousands of replies.
  const taggedPosts = tagIds?.length ? `tagged_posts AS MATERIALIZED (
    SELECT p._id FROM "Posts" p
    WHERE ${tagIds.map(id => postHasTagSql(id, "p")).join(tagMatch === "all" ? " AND " : " OR ")}
  ),` : "";
  return `
    WITH ${taggedPosts} eligible AS (${population}), best AS (
      SELECT DISTINCT ON (d.ref) d.ref, d.revision, e.chunk, e.embedding <=> $(vector)::vector AS distance
      FROM eligible d JOIN "ContentEmbeddings" e ON e."sourceRef" = d.ref AND e."revisionId" = d.revision
      WHERE e.model = $(model) AND e.embedding IS NOT NULL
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
      LEFT JOIN "ContentEmbeddings" e ON e."sourceRef" = '${kind}:' || ${alias}._id AND e.chunk = 0
      WHERE ${eligible[kind]} AND ${filter}
        AND ${alias}.contents_latest IS NOT NULL
        AND (e."revisionId" IS DISTINCT FROM ${alias}.contents_latest OR e.model IS DISTINCT FROM $(model))
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async replace(kind: EmbeddingSourceType, model: string, documents: EmbeddingReplacement[]) {
    if (!documents.length) return 0;
    const alias = kind === "post" ? "p" : "c";
    const byId = new Map(documents.map(doc => [doc.id, doc]));
    return this.getRawDb().tx(async tx => {
      // The provider call can take seconds. Recheck and lock only current sources
      // in a consistent order before replacing their chunks in one transaction.
      const current = await tx.any<{id: string}>(`
        SELECT ${alias}._id AS id FROM ${indexTables[kind]}
        JOIN unnest($(ids)::text[], $(revisions)::text[]) AS batch(id, revision)
          ON ${alias}._id = batch.id AND ${alias}.contents_latest = batch.revision
        WHERE ${eligible[kind]}
        ORDER BY ${alias}._id FOR UPDATE OF ${alias}
      `, {ids: documents.map(doc => doc.id), revisions: documents.map(doc => doc.revision)});
      const refs: string[] = [];
      const rows = [];
      let reused = 0;
      for (const {id} of current) {
        const doc = byId.get(id);
        if (!doc) throw new Error("Unexpected embedding source");
        const ref = `${kind}:${id}`;
        if (doc.vectors === "reuse") {
          const updated = await tx.result(`
            UPDATE "ContentEmbeddings" SET "revisionId" = $(revision)
            WHERE "sourceRef" = $(ref) AND model = $(model) AND "inputHash" = $(hash)
          `, {ref, model, revision: doc.revision, hash: doc.hash});
          if (updated.rowCount) reused++;
          continue;
        }
        refs.push(ref);
        const values = doc.vectors.length ? doc.vectors.map(vectorValue) : [null];
        // Identical neighbors can swamp an HNSW scan. Preserve the original
        // chunk number for snippets, keeping the first copy of each vector.
        const seen = new Set<string | null>();
        for (const [chunk, value] of values.entries()) {
          if (seen.has(value)) continue;
          seen.add(value);
          rows.push({ref, revision: doc.revision, hash: doc.hash, chunk, value});
        }
      }
      if (rows.length) {
        await tx.none('DELETE FROM "ContentEmbeddings" WHERE "sourceRef" = ANY($(refs)::text[])', {refs});
        await tx.none(`
          INSERT INTO "ContentEmbeddings" (_id, "sourceRef", "revisionId", model, "inputHash", chunk, embedding)
          SELECT id, ref, revision, $(model), hash, chunk, value::vector
          FROM unnest($(ids)::text[], $(refs)::text[], $(revisions)::text[], $(hashes)::text[],
            $(chunks)::integer[], $(values)::text[]) AS v(id, ref, revision, hash, chunk, value)
        `, {
          model, ids: rows.map(() => randomId()), refs: rows.map(row => row.ref),
          revisions: rows.map(row => row.revision), hashes: rows.map(row => row.hash),
          chunks: rows.map(row => row.chunk), values: rows.map(row => row.value),
        });
      }
      return refs.length + reused;
    });
  }

  async nearest(input: WritingPopulation, model: string, vector: number[], limit: number) {
    const {publishedAfter, publishedBefore, tagIds, tagMatch, authorIds} = input.filters;
    // A wiki comment has a single direct tag and can't match two distinct required tags.
    const directTagIds = tagMatch === "all" && new Set(tagIds).size > 1 ? [] : tagIds;
    const args = {
      model, vector: vectorValue(vector), limit, directTagIds, authorIds,
      after: publishedAfter === undefined ? null : new Date(publishedAfter),
      before: publishedBefore === undefined ? null : new Date(publishedBefore),
    };
    // Open-ended or wide date ranges can still scan the entire vector table.
    // Keep narrow windows exact, including e.g. one calendar month.
    const dateSpan = (publishedBefore ?? Date.now()) - (publishedAfter ?? 0);
    const selective = authorIds?.length || tagIds?.length || input.filters.af || dateSpan <= 90 * 86400000;
    return this.getRawDb().tx(async tx => {
      await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: searchTimeoutMs});
      if (selective) return tx.any<VectorMatch>(nearestSources(input), args);

      const deadline = performance.now() + searchTimeoutMs;
      // Avoid a sequential scan even when the planner underestimates the
      // cost of reading the out-of-line vectors. Only affect this transaction.
      await tx.none(`
        SET LOCAL enable_seqscan = off;
        SET LOCAL hnsw.iterative_scan = strict_order;
        SET LOCAL hnsw.ef_search = 100;
      `);
      const sql = nearestInPrefix(input);
      const matches = await tx.any<VectorMatch>(sql, {...args, chunkLimit: 400});
      if (matches.length === limit) return matches;

      // A long source, stale revisions or privacy changes can crowd out hits.
      // Expand once, never fall back to an exhaustive scan of the whole archive.
      await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: Math.max(1, Math.floor(deadline - performance.now()))});
      return tx.any<VectorMatch>(sql, {...args, chunkLimit: 3200});
    });
  }
}

export default ContentEmbeddingsRepo;
