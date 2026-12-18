import type { SearchFilterParams } from "@/lib/search/searchFilters";
import { getSqlClientOrThrow } from "@/server/sql/sqlClient";
import {
  getAuthorShownSelector, getPublishedDiscussionSelector, getSearchablePostsAndEventsSelector, getUndeletedUserSelector,
  getViewableCommentsSelector, getViewableTagsSelector, postHasTagParameter,
} from "./helpers";

export interface WritingPopulation {
  types: Array<"posts" | "comments">
  filters: SearchFilterParams
}

interface WritingIds {
  postIds: string[]
  commentIds: string[]
}

export interface SearchableWriting {
  ref: string
  revision: string | null
  userId: string | null
  coauthorUserIds: string[]
}

export const sourceTables = {
  post: `"Posts" p`,
  comment: `"Comments" c LEFT JOIN "Posts" p ON p._id = c."postId"
    LEFT JOIN "Tags" t ON t._id = c."tagId"`,
};

const contentRetained = (source: "p" | "c") => `NOT EXISTS (
  SELECT 1 FROM "Users" u WHERE u._id = ${source}."userId" AND u."deleteContent" IS TRUE
)`;

const publicDiscussion = `p."deletedDraft" IS NOT TRUE AND ${contentRetained("p")} AND p."postedAt" <= NOW()
  AND p."onlyVisibleToLoggedIn" IS NOT TRUE AND p."onlyVisibleToEstablishedAccounts" IS NOT TRUE`;

export const eligibleWriting = {
  post: `${getSearchablePostsAndEventsSelector("p")} AND ${publicDiscussion}`,
  comment: `${getViewableCommentsSelector("c")} AND c."postedAt" <= NOW() AND c.deleted IS NOT TRUE
    AND c."deletedPublic" IS NOT TRUE AND c.spam IS NOT TRUE AND c.retracted IS NOT TRUE AND ${contentRetained("c")}
    AND (c."postId" IS NOT NULL OR c."tagId" IS NOT NULL)
    AND (c."postId" IS NULL OR (${getPublishedDiscussionSelector("p")} AND ${publicDiscussion}))
    AND (c."tagId" IS NULL OR (${getViewableTagsSelector("t")} AND t."isPlaceholderPage" IS NOT TRUE))`,
};

const creditedUsers = `FROM "Users" u WHERE ${getUndeletedUserSelector("u")} AND u."deleteContent" IS NOT TRUE`;

function credits(source: "p" | "c") {
  const users = `${creditedUsers} AND ${getAuthorShownSelector(source)}`;
  const coauthors = source === "p" ? `ARRAY(
    SELECT id FROM unnest(p."coauthorUserIds") id WHERE EXISTS (SELECT 1 ${users} AND u._id = id)
  )` : "ARRAY[]::text[]";
  return `, (SELECT u._id ${users} AND u._id = ${source}."userId") AS "userId", ${coauthors} AS "coauthorUserIds"`;
}

export function writingParams({publishedAfter, publishedBefore, tagIds, tagMatch, authorIds}: SearchFilterParams) {
  return {
    authorIds,
    directTagIds: tagMatch === "all" && new Set(tagIds).size > 1 ? [] : tagIds,
    ...Object.fromEntries((tagIds ?? []).map((id, i) => [`tag${i}`, id])),
    after: publishedAfter === undefined ? null : new Date(publishedAfter),
    before: publishedBefore === undefined ? null : new Date(publishedBefore),
  };
}

type WritingScope = "all" | "neighbors" | "candidates";

export function writingQuery({types, filters}: WritingPopulation, scope: WritingScope) {
  const {af, authorIds, tagIds, tagMatch, publishedAfter, publishedBefore} = filters;
  const tags = tagIds?.map((_, i) => postHasTagParameter(i, "p")).join(tagMatch === "all" ? " AND " : " OR ");
  const queries = [];
  for (const type of types) {
    const post = type === "posts";
    const source = post ? "p" : "c";
    const kind = post ? "post" : "comment";
    const clauses = [eligibleWriting[kind]];
    if (scope === "neighbors") clauses.push(`x.ref LIKE '${kind}:%' AND ${source}._id = split_part(x.ref, ':', 2)`);
    if (scope === "candidates") clauses.push(`${source}._id = ANY($(${kind}Ids)::text[])`);
    if (af) clauses.push(post ? "p.af" : `c.af AND (c."postId" IS NULL OR p.af)`);
    if (publishedAfter !== undefined) clauses.push(`${source}."postedAt" >= $(after)`);
    if (publishedBefore !== undefined) clauses.push(`${source}."postedAt" <= $(before)`);
    if (authorIds?.length) {
      const users = `ARRAY(SELECT u._id::text ${creditedUsers} AND u._id = ANY($(authorIds)::text[]))`;
      const primary = `${source}."userId" = ANY(${users})`;
      clauses.push(getAuthorShownSelector(source), post ? `(${primary} OR p."coauthorUserIds" && ${users})` : primary);
    }
    if (tags) {
      // IN (SELECT ...) inside the OR caused a sequential scan of every comment.
      const field = post ? "p._id" : 'c."postId"';
      const tagged = scope === "all" ? `${field} = ANY(ARRAY(SELECT _id FROM tagged_posts))` : `(${tags})`;
      clauses.push(post ? tagged : `((c."tagId" IS NULL AND ${tagged}) OR c."tagId" = ANY($(directTagIds)::text[]))`);
    }
    const attribution = scope === "candidates" ? credits(source) : "";
    queries.push(`SELECT '${kind}:' || ${source}._id AS ref, ${source}.contents_latest AS revision ${attribution}
      FROM ${sourceTables[kind]} WHERE ${clauses.join(" AND ")}`);
  }
  const sql = queries.join(" UNION ALL ");
  if (!tags || scope !== "all") return sql;
  return `WITH tagged_posts AS MATERIALIZED (SELECT p._id FROM "Posts" p WHERE ${tags}) ${sql}`;
}

export async function getSearchableWriting(ids: WritingIds, filters: SearchFilterParams) {
  const types: WritingPopulation["types"] = [];
  if (ids.postIds.length) types.push("posts");
  if (ids.commentIds.length) types.push("comments");
  if (!types.length) return new Map<string, SearchableWriting>();
  const sql = writingQuery({types, filters}, "candidates");
  const rows = await getSqlClientOrThrow().any<SearchableWriting>(sql, {...ids, ...writingParams(filters)});
  return new Map(rows.map(row => [row.ref, row]));
}
