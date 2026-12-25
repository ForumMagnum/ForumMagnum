import { postStatuses } from "../../lib/collections/posts/constants";
import { type ClassifiedTagFilters, filterModeToAdditiveKarmaModifier, filterModeToMultiplicativeKarmaModifier } from "@/lib/filterSettings";
import { getPgPromiseLib } from "@/server/sqlConnection";

export const getUndeletedUserSelector = (usersTableAlias: string) => `${usersTableAlias}."deleted" IS NOT TRUE`;

export const getAuthorShownSelector = (alias: string) => `${alias}."hideAuthor" IS NOT TRUE`;

export const getCreditedAuthorSelector = (usersTableAlias: string, documentTableAlias: string) => `
  ${getUndeletedUserSelector(usersTableAlias)} AND ${getAuthorShownSelector(documentTableAlias)}
`;

/**
 * When changing this, also update the default view.
 */
export const getViewableSequencesSelector = (sequencesTableAlias?: string) => {
  const aliasPrefix = sequencesTableAlias ? `${sequencesTableAlias}.` : "";
  return `
    ${aliasPrefix}"hidden" = FALSE
  `;
}

/**
 * When changing this, also update the default view.
 */
export const getViewablePostsSelector = (
  postsTableAlias?: string,
  { includeShortform = false }: { includeShortform?: boolean } = {},
) => {
  const aliasPrefix = postsTableAlias ? `${postsTableAlias}.` : "";
  return `
    ${aliasPrefix}"status" = ${postStatuses.STATUS_APPROVED} AND
    ${aliasPrefix}"draft" = FALSE AND
    ${aliasPrefix}"isFuture" = FALSE AND
    ${aliasPrefix}"unlisted" = FALSE AND
    ${includeShortform ? "" : `${aliasPrefix}"shortform" = FALSE AND`}
    ${aliasPrefix}"authorIsUnreviewed" = FALSE AND
    ${aliasPrefix}"hiddenRelatedQuestion" = FALSE AND
    ${aliasPrefix}"isEvent" = FALSE AND
    ${aliasPrefix}"postedAt" IS NOT NULL
  `;
};

export const getSearchablePostsSelector = (postsTableAlias: string) => `
  ${getViewablePostsSelector(postsTableAlias)} AND
  ${postsTableAlias}."rejected" IS NOT TRUE AND
  ${postsTableAlias}."baseScore" >= 0
`;

/**
 * The posts with embeddings for semantic search. Old meetup announcements were
 * never marked as events, so they're recognized by their titles. Posts with
 * negative karma are included here and filtered out when searching.
 */
export const getSemanticSearchPostsSelector = (
  alias: string,
  options?: { includeShortform?: boolean },
) => `
  ${getViewablePostsSelector(alias, options)} AND
  ${alias}."rejected" IS NOT TRUE AND
  ${alias}."onlyVisibleToLoggedIn" IS NOT TRUE AND
  ${alias}."onlyVisibleToEstablishedAccounts" IS NOT TRUE AND
  ${alias}."title" !~* '^\\s*meetup\\s*:'
`;

export const getViewableEventsSelector = (postsTableAlias?: string) => {
  const aliasPrefix = postsTableAlias ? `${postsTableAlias}.` : "";
  return `
    ${aliasPrefix}"isEvent" IS TRUE AND
    ${aliasPrefix}"status" = ${postStatuses.STATUS_APPROVED} AND
    ${aliasPrefix}"draft" IS FALSE AND
    ${aliasPrefix}"isFuture" IS FALSE AND
    ${aliasPrefix}"unlisted" IS FALSE AND
    ${aliasPrefix}"shortform" IS FALSE AND
    ${aliasPrefix}"rejected" IS NOT TRUE AND
    ${aliasPrefix}"authorIsUnreviewed" IS FALSE AND
    ${aliasPrefix}"hiddenRelatedQuestion" IS FALSE AND
    ${aliasPrefix}"postedAt" IS NOT NULL
  `;
};

/**
 * When changing this, also update the default view.
 */
export const getViewableTagsSelector = (tagsTableAlias?: string) => {
  const aliasPrefix = tagsTableAlias ? `${tagsTableAlias}.` : "";
  return `
    ${aliasPrefix}"deleted" = FALSE AND
    ${aliasPrefix}"adminOnly" = FALSE
  `;
}

export const getViewableCommentsSelector = (commentsTableAlias?: string) => {
  const aliasPrefix = commentsTableAlias ? `${commentsTableAlias}.` : "";
  return `
    ${aliasPrefix}"rejected" IS NOT TRUE AND
    ${aliasPrefix}"draft" IS NOT TRUE AND
    ${aliasPrefix}"debateResponse" IS NOT TRUE AND
    ${aliasPrefix}"authorIsUnreviewed" IS NOT TRUE
  `;
};

export const sqlValue = (value: string): string => {
  return `'${getPgPromiseLib().as.value(value)}'`;
}

export const postHasTagExpression = (tagExpression: string, postsTableAlias: string) =>
  `COALESCE((${postsTableAlias}."tagRelevance"->${tagExpression})::INTEGER, 0) > 0`;

const postHasTagSql = (tagId: string, postsTableAlias: string) =>
  postHasTagExpression(sqlValue(tagId), postsTableAlias);

/**
 * When changing this, also update filterSettingsToParams in the posts views.
 */
export const getTagFilterSelector = (tagFilters: ClassifiedTagFilters, postsTableAlias: string): string => {
  const conditions = [
    ...tagFilters.required.map(tag => postHasTagSql(tag.tagId, postsTableAlias)),
    ...tagFilters.hidden.map(tag => `NOT (${postHasTagSql(tag.tagId, postsTableAlias)})`),
  ];
  return conditions.length > 0 ? `(${conditions.join(' AND ')})` : 'TRUE';
}

export const getTagFilterAdditiveKarmaSql = (tagFilters: ClassifiedTagFilters, postsTableAlias: string): string => {
  const terms = tagFilters.softFiltered.map(tag =>
    `(CASE WHEN ${postHasTagSql(tag.tagId, postsTableAlias)} THEN ${filterModeToAdditiveKarmaModifier(tag.filterMode)} ELSE 0 END)`
  );
  return terms.length > 0 ? `(${terms.join(' + ')})` : '0';
}

export const getTagFilterMultiplierSql = (tagFilters: ClassifiedTagFilters, postsTableAlias: string): string => {
  const factors = tagFilters.softFiltered.map(tag =>
    `(CASE WHEN ${postHasTagSql(tag.tagId, postsTableAlias)} THEN ${filterModeToMultiplicativeKarmaModifier(tag.filterMode)} ELSE 1 END)`
  );
  return factors.length > 0 ? `(${factors.join(' * ')})` : '1';
}
