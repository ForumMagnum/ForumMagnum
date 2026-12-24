import type { SearchFilterParams } from "@/lib/search/searchFilters";
import {
  getAuthorShownSelector, getPublishedPostSelector, getSemanticSearchPostsSelector, getUndeletedUserSelector,
  getViewableCommentsSelector, getViewableTagsSelector, postHasTagParameter,
} from "./helpers";

export type EmbeddedCollectionName = "Posts" | "Comments";

export interface PostAndCommentSearchParams {
  collectionNames: EmbeddedCollectionName[]
  filters: SearchFilterParams
  /** Posts with negative karma are left out unless this is set */
  includeNegativeKarma?: boolean
}

export interface SearchDocumentMetadata {
  collectionName: EmbeddedCollectionName
  documentId: string
  revisionId: string | null
  userId: string | null
  coauthorUserIds: string[]
}

export const documentTables = {
  Posts: `"Posts" p`,
  Comments: `"Comments" c LEFT JOIN "Posts" p ON p._id = c."postId"
    LEFT JOIN "Tags" t ON t._id = c."tagId"`,
};

const contentRetained = (alias: "p" | "c") => `NOT EXISTS (
  SELECT 1 FROM "Users" u WHERE u._id = ${alias}."userId" AND u."deleteContent" IS TRUE
)`;

const postVisibilityConditions = `p."deletedDraft" IS NOT TRUE AND ${contentRetained("p")} AND p."postedAt" <= NOW()
  AND p."onlyVisibleToLoggedIn" IS NOT TRUE AND p."onlyVisibleToEstablishedAccounts" IS NOT TRUE`;

export const searchEligibilityConditions = {
  Posts: getSemanticSearchPostsSelector("p"),
  Comments: `${getViewableCommentsSelector("c")} AND c."postedAt" <= NOW() AND c.deleted IS NOT TRUE
    AND c."deletedPublic" IS NOT TRUE AND c.spam IS NOT TRUE AND c.retracted IS NOT TRUE AND ${contentRetained("c")}
    AND (c."postId" IS NOT NULL OR c."tagId" IS NOT NULL)
    AND (c."postId" IS NULL OR (${getPublishedPostSelector("p")} AND ${postVisibilityConditions}))
    AND (c."tagId" IS NULL OR (${getViewableTagsSelector("t")} AND t."isPlaceholderPage" IS NOT TRUE))`,
};

const visibleAuthors = `FROM "Users" u WHERE ${getUndeletedUserSelector("u")} AND u."deleteContent" IS NOT TRUE`;

function authorFields(alias: "p" | "c") {
  const users = `${visibleAuthors} AND ${getAuthorShownSelector(alias)}`;
  const coauthors = alias === "p" ? `ARRAY(
    SELECT id FROM unnest(p."coauthorUserIds") id WHERE EXISTS (SELECT 1 ${users} AND u._id = id)
  )` : "ARRAY[]::text[]";
  return `, (SELECT u._id ${users} AND u._id = ${alias}."userId") AS "userId", ${coauthors} AS "coauthorUserIds"`;
}

export function searchFilterParams({publishedAfter, publishedBefore, tagIds, tagMatch, authorIds}: SearchFilterParams) {
  return {
    authorIds,
    directTagIds: tagMatch === "all" && new Set(tagIds).size > 1 ? [] : tagIds,
    ...Object.fromEntries((tagIds ?? []).map((id, i) => [`tag${i}`, id])),
    after: publishedAfter === undefined ? null : new Date(publishedAfter),
    before: publishedBefore === undefined ? null : new Date(publishedBefore),
  };
}

type SearchCandidateScope = "all" | "neighbors" | "candidates";

export function postAndCommentSearchQuery(input: PostAndCommentSearchParams, scope: SearchCandidateScope) {
  const {collectionNames, filters, includeNegativeKarma} = input;
  const {af, authorIds, tagIds, tagMatch, publishedAfter, publishedBefore} = filters;
  const tags = tagIds?.map((_, i) => postHasTagParameter(i, "p")).join(tagMatch === "all" ? " AND " : " OR ");
  const queries = [];
  for (const collectionName of collectionNames) {
    const post = collectionName === "Posts";
    const alias = post ? "p" : "c";
    const clauses = [searchEligibilityConditions[collectionName]];
    if (scope === "neighbors") clauses.push(`x."collectionName" = '${collectionName}' AND ${alias}._id = x."documentId"`);
    if (scope === "candidates") clauses.push(`${alias}._id = ANY($(${post ? "postIds" : "commentIds"})::text[])`);
    if (post && !includeNegativeKarma) clauses.push('p."baseScore" >= 0');
    if (af) clauses.push(post ? "p.af" : `c.af AND (c."postId" IS NULL OR p.af)`);
    if (publishedAfter !== undefined) clauses.push(`${alias}."postedAt" >= $(after)`);
    if (publishedBefore !== undefined) clauses.push(`${alias}."postedAt" <= $(before)`);
    if (authorIds?.length) {
      const users = `ARRAY(SELECT u._id::text ${visibleAuthors} AND u._id = ANY($(authorIds)::text[]))`;
      const primary = `${alias}."userId" = ANY(${users})`;
      clauses.push(getAuthorShownSelector(alias), post ? `(${primary} OR p."coauthorUserIds" && ${users})` : primary);
    }
    if (tags) {
      // IN (SELECT ...) inside the OR caused a sequential scan of every comment.
      const field = post ? "p._id" : 'c."postId"';
      const tagged = scope === "all" ? `${field} = ANY(ARRAY(SELECT _id FROM tagged_posts))` : `(${tags})`;
      clauses.push(post ? tagged : `((c."tagId" IS NULL AND ${tagged}) OR c."tagId" = ANY($(directTagIds)::text[]))`);
    }
    const authorInfo = scope === "candidates" ? authorFields(alias) : "";
    queries.push(`SELECT '${collectionName}' AS "collectionName", ${alias}._id AS "documentId", ${alias}.contents_latest AS "revisionId" ${authorInfo}
      FROM ${documentTables[collectionName]} WHERE ${clauses.join(" AND ")}`);
  }
  const sql = queries.join(" UNION ALL ");
  if (!tags || scope !== "all") return sql;
  return `WITH tagged_posts AS MATERIALIZED (SELECT p._id FROM "Posts" p WHERE ${tags}) ${sql}`;
}
