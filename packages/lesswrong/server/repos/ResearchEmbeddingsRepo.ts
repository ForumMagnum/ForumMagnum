import { randomId } from "@/lib/random";
import type { WritingPopulation } from "@/lib/search/searchFilters";
import { postStatuses } from "@/lib/collections/posts/constants";
import { researchVectorSize } from "@/lib/collections/researchEmbeddings/newSchema";
import ResearchEmbeddings from "@/server/collections/researchEmbeddings/collection";
import AbstractRepo from "./AbstractRepo";
import { getViewableTagsSelector, postHasTagSql, publicCommentScoreSql } from "./helpers";

const searchTimeoutMs = 3000;

interface ResearchReplacement {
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

export type ResearchSourceType = "post" | "comment";

export interface ResearchSource {
  id: string
  revision: string
  html: string | null
  previousHash: string | null
}

const submittedPost = `p.draft IS FALSE AND p."deletedDraft" IS NOT TRUE
  AND p.status <> ${postStatuses.STATUS_DELETED} AND p."postedAt" <= NOW()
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

const submitted = {
  post: `${submittedPost} AND p.shortform IS NOT TRUE`,
  comment: `c.draft IS FALSE AND c."postedAt" <= NOW() AND c.deleted IS NOT TRUE AND c."deletedPublic" IS NOT TRUE
    AND (c."postId" IS NOT NULL OR c."tagId" IS NOT NULL)
    AND (c."postId" IS NULL OR (${submittedPost}))
    AND (c."tagId" IS NULL OR (${getViewableTagsSelector("t")} AND t."isPlaceholderPage" IS NOT TRUE))`,
};

const approvedPost = `p.status = $(approved) AND p.rejected IS NOT TRUE AND p."authorIsUnreviewed" IS NOT TRUE`;

function populationQuery(type: "posts" | "comments", input: WritingPopulation, byRef = false) {
  const post = type === "posts";
  const source = post ? "p" : "c";
  const {af, authorIds, tagIds, publishedAfter, publishedBefore} = input.filters;
  const kind = post ? "post" : "comment";
  const clauses = [submitted[kind]];
  if (post) {
    clauses.push(approvedPost);
  } else {
    clauses.push(
      `(c."postId" IS NULL OR (${approvedPost}))`,
      'c.rejected IS NOT TRUE AND c.spam IS NOT TRUE AND c.retracted IS NOT TRUE',
      '(c."authorIsUnreviewed" IS NOT TRUE OR c."postedAt" <= $(hideSince))',
    );
  }
  if (byRef) {
    clauses.push(`x.ref LIKE '${kind}:%' AND ${source}._id = split_part(x.ref, ':', 2)`);
  }
  if (af) clauses.push(`${source}.af`);
  if (publishedAfter !== undefined) clauses.push(`${source}."postedAt" >= $(after)`);
  if (publishedBefore !== undefined) clauses.push(`${source}."postedAt" < $(before)`);
  if (authorIds) {
    const primary = `(${source}."hideAuthor" IS NOT TRUE AND ${source}."userId" = ANY($(authorIds)::text[]))`;
    clauses.push(post ? `(${primary} OR p."coauthorUserIds" && $(authorIds)::text[])` : primary);
  }
  if (tagIds?.length) {
    // An array lets Postgres combine the postId and tagId indexes. IN (SELECT ...)
    // under this OR led to a sequential scan of every comment.
    const tagged = "ANY(ARRAY(SELECT _id FROM tagged_posts))";
    clauses.push(post ? `p._id = ${tagged}` : `((c."tagId" IS NULL AND c."postId" = ${tagged})
      OR c."tagId" = ANY($(directTagIds)::text[]))`);
  }
  if (input.karmaAbove !== undefined) {
    const field = input.karmaField === "baseScore" ? "baseScore" : "afBaseScore";
    const score = post ? `p."${field}"` : publicCommentScoreSql("c", field);
    clauses.push(`${score} > $(karmaAbove)`);
  }
  return `SELECT '${kind}:' || ${source}._id AS ref, ${source}.contents_latest AS revision
    FROM ${sourceTables[kind]} WHERE ${clauses.join(" AND ")}`;
}

function nearestInPrefix(input: WritingPopulation) {
  const population = input.types.map(type => populationQuery(type, input, true)).join(" UNION ALL ");
  const kind = input.types[0] === "posts" ? "post" : "comment";
  const restrictType = input.types.length === 1 ? `AND e."sourceRef" LIKE '${kind}:%'` : "";
  return `
    WITH chunks AS (
      SELECT e."sourceRef" AS ref, e."revisionId" AS revision, e.chunk, e.embedding <=> $(vector)::vector AS distance
      FROM "ResearchEmbeddings" e
      WHERE e.model = $(model) AND e.embedding IS NOT NULL ${restrictType}
      ORDER BY distance, ref, chunk LIMIT $(chunkLimit)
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
      FROM eligible d JOIN "ResearchEmbeddings" e ON e."sourceRef" = d.ref AND e."revisionId" = d.revision
      WHERE e.model = $(model) AND e.embedding IS NOT NULL
      ORDER BY d.ref, distance, e.chunk
    )
    SELECT * FROM best ORDER BY distance, ref LIMIT $(limit)
  `;
}

function vectorValue(vector: number[]) {
  if (vector.length !== researchVectorSize || !vector.every(Number.isFinite) || !vector.some(Boolean)) {
    throw new Error("Invalid research embedding");
  }
  return JSON.stringify(vector);
}

class ResearchEmbeddingsRepo extends AbstractRepo<"ResearchEmbeddings"> {
  constructor() {
    super(ResearchEmbeddings);
  }

  async sourceVector(ref: string, revision: string, model: string) {
    const {embedding} = await this.getRawDb().one<{embedding: number[] | null}>(`
      SELECT AVG(embedding) AS embedding
      FROM "ResearchEmbeddings"
      WHERE "sourceRef" = $(ref) AND "revisionId" = $(revision) AND model = $(model)
    `, {ref, revision, model});
    return embedding?.some(Boolean) ? embedding : null;
  }

  async pending(kind: ResearchSourceType, model: string, scope: {ids: string[]} | {after: string, limit: number}) {
    const alias = kind === "post" ? "p" : "c";
    const contents = kind === "post" ? 'r.html' : "c.contents->>'html'";
    const filter = "ids" in scope ? `${alias}._id = ANY($(ids)::text[])` : `${alias}._id > $(after)`;
    return this.getRawDb().any<ResearchSource>(`
      SELECT ${alias}._id AS id, ${alias}.contents_latest AS revision, ${contents} AS html,
        CASE WHEN e.model = $(model) THEN e."inputHash" END AS "previousHash"
      FROM ${indexTables[kind]}
      LEFT JOIN "ResearchEmbeddings" e ON e."sourceRef" = '${kind}:' || ${alias}._id AND e.chunk = 0
      WHERE ${submitted[kind]} AND ${filter} AND ${alias}.contents_latest IS NOT NULL
        AND (e."revisionId" IS DISTINCT FROM ${alias}.contents_latest OR e.model IS DISTINCT FROM $(model))
      ORDER BY ${alias}._id
      LIMIT $(limit)
    `, {model, ...scope, limit: "ids" in scope ? scope.ids.length : scope.limit});
  }

  async replace(kind: ResearchSourceType, model: string, documents: ResearchReplacement[]) {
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
        WHERE ${submitted[kind]}
        ORDER BY ${alias}._id FOR UPDATE OF ${alias}
      `, {ids: documents.map(doc => doc.id), revisions: documents.map(doc => doc.revision)});
      const refs: string[] = [];
      const rows = [];
      let reused = 0;
      for (const {id} of current) {
        const doc = byId.get(id);
        if (!doc) throw new Error("Unexpected research source");
        const ref = `${kind}:${id}`;
        if (doc.vectors === "reuse") {
          const updated = await tx.result(`
            UPDATE "ResearchEmbeddings" SET "revisionId" = $(revision)
            WHERE "sourceRef" = $(ref) AND model = $(model) AND "inputHash" = $(hash)
          `, {ref, model, revision: doc.revision, hash: doc.hash});
          if (updated.rowCount) reused++;
          continue;
        }
        refs.push(ref);
        const values = doc.vectors.length ? doc.vectors.map(vectorValue) : [null];
        for (const [chunk, value] of values.entries()) {
          rows.push({ref, revision: doc.revision, hash: doc.hash, chunk, value});
        }
      }
      if (rows.length) {
        await tx.none('DELETE FROM "ResearchEmbeddings" WHERE "sourceRef" = ANY($(refs)::text[])', {refs});
        await tx.none(`
          INSERT INTO "ResearchEmbeddings" (_id, "sourceRef", "revisionId", model, "inputHash", chunk, embedding)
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
      model, vector: vectorValue(vector), limit, directTagIds, authorIds, karmaAbove: input.karmaAbove,
      approved: postStatuses.STATUS_APPROVED, hideSince: input.hideUnreviewedSince,
      after: publishedAfter === undefined ? null : new Date(publishedAfter),
      before: publishedBefore === undefined ? null : new Date(publishedBefore),
    };
    const filtered = input.karmaAbove !== undefined || Object.values(input.filters).some(value => value !== undefined);
    return this.getRawDb().tx(async tx => {
      await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: searchTimeoutMs});
      if (!filtered) {
        const deadline = performance.now() + searchTimeoutMs;
        // Limit the sort before visibility checks. An unseen chunk can't displace
        // a full page, but stale, private or repeated chunks can leave it short.
        const sources = await tx.any<VectorMatch>(nearestInPrefix(input), {...args, chunkLimit: limit * 8});
        if (sources.length === limit) return sources;

        await tx.none("SET LOCAL statement_timeout = $(ms)", {ms: Math.max(1, Math.floor(deadline - performance.now()))});
      }
      return tx.any<VectorMatch>(nearestSources(input), args);
    });
  }
}

export default ResearchEmbeddingsRepo;
