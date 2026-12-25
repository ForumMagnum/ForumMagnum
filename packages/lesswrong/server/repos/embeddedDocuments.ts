import {
  getAuthorShownSelector, getSemanticSearchPostsSelector, getViewableCommentsSelector, getViewableTagsSelector,
} from "./helpers";

export type EmbeddedCollectionName = "Posts" | "Comments" | "Tags";

/** The fields that searches filter by, which are stored with each chunk */
export interface EmbeddingFilterFields {
  /** The post itself, or the post that a comment is on */
  postId: string | null
  /** The wiki page itself, or the wiki page that a comment is on */
  tagId: string | null
  /** Null if the author is hidden */
  userId: string | null
  postedAt: Date
  af: boolean
}

interface EmbeddedCollection {
  alias: string
  tables: string
  /** Only joined when reading the document's text */
  textJoins: string
  title: string
  html: string
  contextTitle: string
  contextHtml: string
  /** Identifies the text and its context */
  textVersion: string[]
  eligible: string
  filterFields: Record<keyof EmbeddingFilterFields, string>
}

const contentRetained = (alias: string) => `NOT EXISTS (
  SELECT 1 FROM "Users" u WHERE u._id = ${alias}."userId" AND u."deleteContent" IS TRUE
)`;

const postIsPublic = (options?: {includeShortform?: boolean}) => `${getSemanticSearchPostsSelector("p", options)}
  AND p."deletedDraft" IS NOT TRUE AND p."postedAt" <= NOW() AND ${contentRetained("p")}`;

const commentIsPublic = (alias: string) => `${getViewableCommentsSelector(alias)} AND ${alias}.deleted IS NOT TRUE
  AND ${alias}."deletedPublic" IS NOT TRUE AND ${alias}.spam IS NOT TRUE AND ${alias}.retracted IS NOT TRUE
  AND ${contentRetained(alias)}`;

const wikiPageVisible = `${getViewableTagsSelector("t")} AND t."isPlaceholderPage" IS NOT TRUE`;

const shownAuthor = (alias: string) => `CASE WHEN ${getAuthorShownSelector(alias)} THEN ${alias}."userId" END`;

export const embeddedCollections: Record<EmbeddedCollectionName, EmbeddedCollection> = {
  Posts: {
    alias: "p",
    tables: `"Posts" p`,
    // This is a primary-key lookup. LIMIT 1 keeps Postgres from estimating a
    // single match across all posts and checking every revision before paging.
    textJoins: `LEFT JOIN LATERAL (
      SELECT r.html FROM "Revisions" r
      WHERE r._id = p.contents_latest AND r."documentId" = p._id AND r.draft IS NOT TRUE
      LIMIT 1
    ) r ON TRUE`,
    title: "p.title",
    html: "r.html",
    contextTitle: "NULL",
    contextHtml: "NULL",
    textVersion: ["p.contents_latest", "p.title"],
    eligible: postIsPublic(),
    filterFields: {
      postId: "p._id",
      tagId: "NULL",
      userId: shownAuthor("p"),
      postedAt: 'p."postedAt"',
      af: "p.af",
    },
  },
  Comments: {
    alias: "c",
    tables: `"Comments" c LEFT JOIN "Posts" p ON p._id = c."postId"
      LEFT JOIN "Tags" t ON t._id = c."tagId"`,
    textJoins: `LEFT JOIN "Comments" parent ON parent._id = c."parentCommentId" AND ${commentIsPublic("parent")}`,
    title: "NULL",
    html: "c.contents->>'html'",
    contextTitle: "CASE WHEN p.shortform IS NOT TRUE THEN COALESCE(p.title, t.name) END",
    contextHtml: "parent.contents->>'html'",
    textVersion: ["c.contents_latest", "COALESCE(p.title, t.name)", "parent._id", "parent.contents_latest"],
    eligible: `${commentIsPublic("c")} AND c."postedAt" <= NOW()
      AND (c."postId" IS NOT NULL OR c."tagId" IS NOT NULL)
      AND (c."postId" IS NULL OR (${postIsPublic({includeShortform: true})}))
      AND (c."tagId" IS NULL OR (${wikiPageVisible}))`,
    filterFields: {
      postId: 'c."postId"',
      tagId: 'c."tagId"',
      userId: shownAuthor("c"),
      postedAt: 'c."postedAt"',
      af: 'c.af AND (c."postId" IS NULL OR p.af)',
    },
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
    textVersion: ["t.name", "t.description->>'html'", "lenses.html"],
    // A tag with no description can still be found by its name, and leads to its posts
    eligible: `${wikiPageVisible} AND (t."wikiOnly" IS NOT TRUE OR t.description->>'html' <> '')`,
    filterFields: {
      postId: "NULL",
      tagId: "t._id",
      userId: "NULL",
      postedAt: 't."createdAt"',
      af: "TRUE",
    },
  },
};

/** Changes whenever the stored embeddings or filter fields could be out of date */
export function getVersionSql({textVersion, filterFields}: EmbeddedCollection): string {
  const {postId, tagId, userId, postedAt, af} = filterFields;
  return `md5(ROW(${[...textVersion, postId, tagId, userId, `EXTRACT(EPOCH FROM ${postedAt})`, af].join(", ")})::text)`;
}
