import type { SearchExclusions, SearchFilterParams } from "@/lib/search/searchFilters";
import {
  getAuthorShownSelector, getSemanticSearchPostsSelector, getUndeletedUserSelector, getViewableCommentsSelector,
  getViewableTagsSelector, postHasTagParameter,
} from "./helpers";

export type EmbeddedCollectionName = "Posts" | "Comments" | "Tags";

export interface EmbeddedDocumentSearchParams {
  collectionNames: EmbeddedCollectionName[]
  filters: SearchFilterParams
  exclusions?: SearchExclusions
  /** Posts with negative karma are left out unless this is set */
  includeNegativeKarma?: boolean
}

interface EmbeddedCollection {
  alias: string
  tables: string
  /** Joined to the tables when the document's text is needed */
  textJoins: string
  /** Put at the start of every piece of the text */
  title: string
  html: string
  /** What the document is about or replies to, which is read along with it but doesn't get embeddings of its own */
  contextTitle: string
  contextHtml: string
  /** Changes whenever the title or the text does */
  version: string
  eligible: string
  publishedAt: string
  onAlignmentForum: string
  byAuthors: (userIds: string) => string
  withTags: (postHasTags: (postId: string) => string, tagIds: string) => string
  onPosts: (postIds: string) => string
}

const contentRetained = (alias: string) => `NOT EXISTS (
  SELECT 1 FROM "Users" u WHERE u._id = ${alias}."userId" AND u."deleteContent" IS TRUE
)`;

const commentIsPublic = (alias: string) => `${getViewableCommentsSelector(alias)} AND ${alias}.deleted IS NOT TRUE
  AND ${alias}."deletedPublic" IS NOT TRUE AND ${alias}.spam IS NOT TRUE AND ${alias}.retracted IS NOT TRUE
  AND ${contentRetained(alias)}`;

const commentedPostEligible = `${getSemanticSearchPostsSelector("p", {includeShortform: true})}
  AND p."deletedDraft" IS NOT TRUE AND p."postedAt" <= NOW() AND ${contentRetained("p")}`;

const wikiPageVisible = `${getViewableTagsSelector("t")} AND t."isPlaceholderPage" IS NOT TRUE`;

export const embeddedCollections: Record<EmbeddedCollectionName, EmbeddedCollection> = {
  Posts: {
    alias: "p",
    tables: `"Posts" p`,
    // This is a primary-key lookup. LIMIT 1 keeps Postgres from estimating a
    // single match across all posts and checking every revision before paging.
    textJoins: `JOIN LATERAL (
      SELECT r.html FROM "Revisions" r
      WHERE r._id = p.contents_latest AND r."documentId" = p._id
        AND r."collectionName" = 'Posts' AND r."fieldName" = 'contents' AND r.draft IS NOT TRUE
      LIMIT 1
    ) r ON TRUE`,
    title: "p.title",
    html: "r.html",
    contextTitle: "NULL",
    contextHtml: "NULL",
    version: "md5(p.contents_latest || p.title)",
    eligible: getSemanticSearchPostsSelector("p"),
    publishedAt: 'p."postedAt"',
    onAlignmentForum: "p.af",
    byAuthors: userIds => `${getAuthorShownSelector("p")} AND (p."userId" = ANY(${userIds}) OR p."coauthorUserIds" && ${userIds})`,
    withTags: postHasTags => postHasTags("p._id"),
    onPosts: postIds => `p._id = ANY(${postIds})`,
  },
  Comments: {
    alias: "c",
    tables: `"Comments" c LEFT JOIN "Posts" p ON p._id = c."postId"
      LEFT JOIN "Tags" t ON t._id = c."tagId"`,
    textJoins: "",
    title: "NULL",
    html: "c.contents->>'html'",
    contextTitle: "CASE WHEN p.shortform IS NOT TRUE THEN COALESCE(p.title, t.name) END",
    contextHtml: `(
      SELECT parent.contents->>'html' FROM "Comments" parent
      WHERE parent._id = c."parentCommentId" AND ${commentIsPublic("parent")}
    )`,
    version: "c.contents_latest",
    eligible: `${commentIsPublic("c")} AND c."postedAt" <= NOW()
      AND (c."postId" IS NOT NULL OR c."tagId" IS NOT NULL)
      AND (c."postId" IS NULL OR (${commentedPostEligible}))
      AND (c."tagId" IS NULL OR (${wikiPageVisible}))`,
    publishedAt: 'c."postedAt"',
    onAlignmentForum: `c.af AND (c."postId" IS NULL OR p.af)`,
    byAuthors: userIds => `${getAuthorShownSelector("c")} AND c."userId" = ANY(${userIds})`,
    withTags: (postHasTags, tagIds) => `((c."tagId" IS NULL AND ${postHasTags('c."postId"')}) OR c."tagId" = ANY(${tagIds}))`,
    onPosts: postIds => `c."postId" = ANY(${postIds})`,
  },
  Tags: {
    alias: "t",
    tables: `"Tags" t`,
    // The other versions of the page, in the same form as in the keyword search index
    textJoins: `LEFT JOIN LATERAL (
      SELECT string_agg(
        concat('<h2>', md."tabTitle", ': ' || NULLIF(md."tabSubtitle", ''), '</h2>', r.html), ' ' ORDER BY md.index
      ) AS html
      FROM "MultiDocuments" md JOIN "Revisions" r ON r._id = md.contents_latest
      WHERE md."parentDocumentId" = t._id AND md."collectionName" = 'Tags' AND md."fieldName" = 'description'
        AND md.deleted IS NOT TRUE
    ) lenses ON TRUE`,
    title: "t.name",
    html: "concat_ws(' ', t.description->>'html', lenses.html)",
    contextTitle: "NULL",
    contextHtml: "NULL",
    version: "md5(concat_ws(' ', t.name, t.description->>'html', lenses.html))",
    // A tag with no description can still be found by its name, and leads to its posts
    eligible: `${wikiPageVisible} AND (t."wikiOnly" IS NOT TRUE OR t.description->>'html' <> '')`,
    publishedAt: 't."createdAt"',
    onAlignmentForum: "TRUE",
    byAuthors: () => "FALSE",
    withTags: (_, tagIds) => `t._id = ANY(${tagIds})`,
    onPosts: () => "FALSE",
  },
};

const idsParameter = (name: string) => `$(${name})::text[]`;

const creditableAuthorIds = (parameterName: string) => `ARRAY(
  SELECT u._id::text FROM "Users" u
  WHERE ${getUndeletedUserSelector("u")} AND u."deleteContent" IS NOT TRUE AND u._id = ANY(${idsParameter(parameterName)})
)`;

const numberedParameters = (prefix: string, ids: string[] = []) => Object.fromEntries(ids.map((id, i) => [`${prefix}${i}`, id]));

const postHasTagParameters = (prefix: string, tagIds: string[], operator: "AND" | "OR") =>
  tagIds.map((_, i) => postHasTagParameter(`${prefix}${i}`, "p")).join(` ${operator} `);

export function searchFilterParams({filters, exclusions}: EmbeddedDocumentSearchParams) {
  const {publishedAfter, publishedBefore, tagIds, tagMatch, authorIds} = filters;
  return {
    authorIds,
    directTagIds: tagMatch === "all" && new Set(tagIds).size > 1 ? [] : tagIds,
    ...numberedParameters("tag", tagIds),
    excludedAuthorIds: exclusions?.authorIds,
    excludedTagIds: exclusions?.tagIds,
    ...numberedParameters("excludedTag", exclusions?.tagIds),
    excludedPostIds: exclusions?.postIds,
    excludedCommentIds: exclusions?.commentIds,
    after: publishedAfter === undefined ? null : new Date(publishedAfter),
    before: publishedBefore === undefined ? null : new Date(publishedBefore),
  };
}

function excludedDocuments(
  {alias, byAuthors, withTags, onPosts}: EmbeddedCollection,
  {authorIds, tagIds, postIds, commentIds}: SearchExclusions,
): string[] {
  const postHasTags = () => `(${postHasTagParameters("excludedTag", tagIds, "OR")})`;
  return [
    ...(authorIds.length ? [byAuthors(creditableAuthorIds("excludedAuthorIds"))] : []),
    ...(tagIds.length ? [withTags(postHasTags, idsParameter("excludedTagIds"))] : []),
    ...(postIds.length ? [onPosts(idsParameter("excludedPostIds"))] : []),
    ...(commentIds.length ? [`${alias}._id = ANY(${idsParameter("excludedCommentIds")})`] : []),
  ];
}

/** Selects the documents that match the filters. With "neighbors", only looks at the document that x refers to. */
export function embeddedDocumentsQuery(input: EmbeddedDocumentSearchParams, scope: "all" | "neighbors") {
  const {collectionNames, filters, exclusions, includeNegativeKarma} = input;
  const {af, authorIds, tagIds, tagMatch, publishedAfter, publishedBefore} = filters;
  const tags = postHasTagParameters("tag", tagIds ?? [], tagMatch === "all" ? "AND" : "OR");
  // IN (SELECT ...) inside the OR caused a sequential scan of every comment.
  const postHasTags = (postId: string) => scope === "all" ? `${postId} = ANY(ARRAY(SELECT _id FROM tagged_posts))` : `(${tags})`;

  const queries = [];
  for (const collectionName of collectionNames) {
    const {alias, tables, eligible, publishedAt, onAlignmentForum, byAuthors, withTags} = embeddedCollections[collectionName];
    const clauses = [eligible];
    if (scope === "neighbors") clauses.push(`x."collectionName" = '${collectionName}' AND ${alias}._id = x."documentId"`);
    if (collectionName === "Posts" && !includeNegativeKarma) clauses.push('p."baseScore" >= 0');
    if (af) clauses.push(onAlignmentForum);
    if (publishedAfter !== undefined) clauses.push(`${publishedAt} >= $(after)`);
    if (publishedBefore !== undefined) clauses.push(`${publishedAt} <= $(before)`);
    if (authorIds?.length) clauses.push(byAuthors(creditableAuthorIds("authorIds")));
    if (tags) clauses.push(withTags(postHasTags, idsParameter("directTagIds")));
    if (exclusions) {
      // NOT would also leave out documents where this is null, like comments on wikitags, which have no post
      clauses.push(...excludedDocuments(embeddedCollections[collectionName], exclusions).map(matches => `(${matches}) IS NOT TRUE`));
    }
    queries.push(`SELECT '${collectionName}' AS "collectionName", ${alias}._id AS "documentId" FROM ${tables} WHERE ${clauses.join(" AND ")}`);
  }
  const sql = queries.join(" UNION ALL ");
  if (!tags || scope !== "all") return sql;
  return `WITH tagged_posts AS MATERIALIZED (SELECT p._id FROM "Posts" p WHERE ${tags}) ${sql}`;
}
