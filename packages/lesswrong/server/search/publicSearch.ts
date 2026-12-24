import { GraphQLError } from "graphql";
import difference from "lodash/difference";
import groupBy from "lodash/groupBy";
import intersection from "lodash/intersection";
import keyBy from "lodash/keyBy";
import truncate from "lodash/truncate";
import uniq from "lodash/uniq";
import { loadByIds } from "@/lib/loaders";
import { maxSearchFilterIds, type SearchExclusions, type SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { accessFilterMultiple } from "@/lib/utils/schemaUtils";
import { filterNonnull, objectKeys } from "@/lib/utils/typeGuardUtils";
import { embeddingChunks } from "@/server/contentEmbeddings";
import { collectionNameToConfig } from "@/server/search/elastic/ElasticConfig";
import type { IncludeNegativeKarma } from "@/server/search/elastic/ElasticQuery";
import { readSearch } from "@/server/search/elastic/ElasticSearchReading";
import type { QueryToken } from "@/server/search/elastic/parseQuery";
import { canSearchByMeaning, loadSearchDocuments, type SearchMatch, type SearchMode, searchModes } from "@/server/search/publicSearchRanking";
import { htmlToTextDefault } from "@/lib/htmlToText";

export type SearchResultType = Lowercase<SearchIndexCollectionName>;
export const searchResultTypes: SearchResultType[] = ["posts", "comments", "tags", "users", "sequences"];

const maxQueryLength = 1000;
const semanticSnippetLength = 300;

const operatorNames: Record<QueryToken["type"], string | null> = {
  should: null,
  must: "the quotes",
  not: "the excluded word",
  user: "the author operator",
  tag: "the tag operator",
};

const typesWithoutAuthors: SearchResultType[] = ["tags"];
const typesWithoutTags: SearchResultType[] = ["users", "sequences"];
const typesWithoutEmbeddings = searchResultTypes.filter(type => !canSearchByMeaning(type));

export interface PublicSearchFilters {
  mode: SearchMode;
  types?: SearchResultType[] | null;
  authorSlugs?: string[] | null;
  tagSlugs?: string[] | null;
  after?: Date | null;
  before?: Date | null;
  includeNegativeKarma?: boolean | null;
  excludeAuthorSlugs?: string[] | null;
  excludeTagSlugs?: string[] | null;
  excludePostsAndComments?: string[] | null;
  excludeCommentsAndReplies?: string[] | null;
}

export interface ResolvedSearchFilters {
  mode: SearchMode;
  types: SearchResultType[];
  params: SearchFilterParams;
  exclusions?: SearchExclusions;
  includeNegativeKarma: IncludeNegativeKarma;
}

export interface PublicSearchPage {
  query: string;
  limit: number;
  offset: number;
}

export interface PublicSearchResult {
  type: SearchResultType;
  snippet: string | null;
  post?: Partial<DbPost>;
  comment?: Partial<DbComment>;
  tag?: Partial<DbTag>;
  user?: Partial<DbUser>;
  sequence?: Partial<DbSequence>;
  hit: SearchDocument;
}

interface PublicSearchResults {
  results: PublicSearchResult[];
  /** The number of keyword matches, or null if there was no keyword search */
  totalCount: number | null;
  /** Anything the reader should know about how the search was done */
  notice?: string;
}

export function searchInputError(message: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT", noSentryCapture: true } });
}

export function parseSearchMode(value: string): SearchMode {
  const validModes = objectKeys(searchModes);
  const mode = validModes.find(validMode => validMode === value.toLowerCase());
  if (!mode) {
    throw searchInputError(`Unknown mode "${value}". Valid modes: ${validModes.join(", ")}.`);
  }
  return mode;
}

/** JavaScript reads dates like 2022-02-31 as a day in the next month */
function isCalendarDate(day: string): boolean {
  const date = new Date(day);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
}

export function parseSearchDate(name: string, value?: string | null): Date | null {
  if (!value) return null;
  const hasTimeWithoutOffset = value.includes("T") && !/(Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const date = new Date(hasTimeWithoutOffset ? `${value}Z` : value);
  const hasValidFormat = /^\d{4}-\d{2}-\d{2}(T.+)?$/.test(value);
  if (!hasValidFormat || Number.isNaN(date.getTime()) || !isCalendarDate(value.slice(0, 10))) {
    throw searchInputError(`Invalid ${name} date "${value}". Use YYYY-MM-DD or a full ISO 8601 time.`);
  }
  return date;
}

async function getAuthorId(slug: string, { Users }: ResolverContext): Promise<string> {
  const user = await Users.findOne({ slug }) ?? await Users.findOne({ oldSlugs: slug });
  if (!user) {
    throw searchInputError(`Unknown author "${slug}". Use the slug from the author's profile URL, /users/{slug}.`);
  }
  return user._id;
}

function getAuthorIds(slugs: string[], context: ResolverContext): Promise<string[]> {
  return Promise.all(slugs.map(slug => getAuthorId(slug, context)));
}

async function getTagId(slug: string, { Tags }: ResolverContext): Promise<string> {
  const tag = await Tags.findOne({ slug, deleted: false }) ?? await Tags.findOne({ oldSlugs: slug, deleted: false });
  if (!tag) {
    throw searchInputError(`Unknown tag "${slug}". Use the slug from the wikitag's URL, /w/{slug}.`);
  }
  return tag._id;
}

function getTagIds(slugs: string[], context: ResolverContext): Promise<string[]> {
  return Promise.all(slugs.map(slug => getTagId(slug, context)));
}

async function loadViewableDocuments<N extends SearchIndexCollectionName>(collectionName: N, ids: string[], context: ResolverContext) {
  const documents = await loadByIds(context, collectionName, ids);
  return await accessFilterMultiple(context.currentUser, collectionName, documents, context);
}

function rejectUnknownIds(type: "post" | "comment", ids: string[], viewableDocuments: { _id?: string }[]) {
  const viewableIds = viewableDocuments.map(({ _id }) => _id);
  const unknownId = ids.find(id => !viewableIds.includes(id));
  if (unknownId !== undefined) {
    throw searchInputError(`Unknown ${type} "${unknownId}". Use the ID from the ${type}'s URL.`);
  }
}

async function checkPostIds(ids: string[], context: ResolverContext): Promise<string[]> {
  rejectUnknownIds("post", ids, await loadViewableDocuments("Posts", ids, context));
  return ids;
}

/** Comments don't have the access rules of the post or wikitag that they're on, so those are checked too */
async function getThreadCommentIds(ids: string[], context: ResolverContext): Promise<string[]> {
  if (!ids.length) return [];
  const comments = await loadViewableDocuments("Comments", ids, context);
  const [posts, tags] = await Promise.all([
    loadViewableDocuments("Posts", filterNonnull(comments.map(({ postId }) => postId)), context),
    loadViewableDocuments("Tags", filterNonnull(comments.map(({ tagId }) => tagId)), context),
  ]);
  const viewablePageIds = [...posts, ...tags].map(({ _id }) => _id);
  const viewableComments = comments.filter(({ postId, tagId }) => (
    filterNonnull([postId, tagId]).every(pageId => viewablePageIds.includes(pageId))
  ));
  rejectUnknownIds("comment", ids, viewableComments);
  return await context.repos.comments.getCommentIdsWithReplies(ids);
}

function rejectTypes(types: SearchResultType[] | null | undefined, unsupportedTypes: SearchResultType[], feature: string) {
  const invalidTypes = intersection(types, unsupportedTypes);
  if (invalidTypes.length) {
    throw searchInputError(`${feature} can't be used when searching for ${invalidTypes.join(" or ")}.`);
  }
}

function getSearchableTypes({ mode, types, authorSlugs, tagSlugs }: PublicSearchFilters): SearchResultType[] {
  const withoutAuthors = authorSlugs?.length ? typesWithoutAuthors : [];
  const withoutTags = tagSlugs?.length ? typesWithoutTags : [];
  const withoutEmbeddings = mode === "semantic" ? typesWithoutEmbeddings : [];
  rejectTypes(types, withoutAuthors, "The author filter");
  rejectTypes(types, withoutTags, "The tag filter");
  rejectTypes(types, withoutEmbeddings, "Semantic mode");
  return types?.length ? uniq(types) : difference(searchResultTypes, withoutAuthors, withoutTags, withoutEmbeddings);
}

export async function resolveSearchFilters(filters: PublicSearchFilters, context: ResolverContext): Promise<ResolvedSearchFilters> {
  const { after, before } = filters;
  const { authorSlugs, tagSlugs, excludeAuthorSlugs, excludeTagSlugs, excludePostsAndComments, excludeCommentsAndReplies } = filters;
  const valueLists = [authorSlugs, tagSlugs, excludeAuthorSlugs, excludeTagSlugs, excludePostsAndComments, excludeCommentsAndReplies];
  if (valueLists.some(values => (values?.length ?? 0) > maxSearchFilterIds)) {
    throw searchInputError(`Each filter takes at most ${maxSearchFilterIds} values.`);
  }
  if (after && before && after >= before) {
    throw searchInputError("The after date must be earlier than the before date.");
  }
  const types = getSearchableTypes(filters);
  const [authorIds, tagIds, excludedAuthorIds, excludedTagIds, excludedPostIds, excludedCommentIds] = await Promise.all([
    getAuthorIds(authorSlugs ?? [], context),
    getTagIds(tagSlugs ?? [], context),
    getAuthorIds(excludeAuthorSlugs ?? [], context),
    getTagIds(excludeTagSlugs ?? [], context),
    checkPostIds(excludePostsAndComments ?? [], context),
    getThreadCommentIds(excludeCommentsAndReplies ?? [], context),
  ]);
  return {
    mode: filters.mode,
    types,
    params: {
      authorIds,
      tagIds,
      publishedAfter: after?.getTime(),
      publishedBefore: before ? before.getTime() - 1 : undefined,
      af: context.forumType === "AlignmentForum" ? true : undefined,
    },
    exclusions: {
      authorIds: excludedAuthorIds,
      tagIds: excludedTagIds,
      postIds: excludedPostIds,
      commentIds: excludedCommentIds,
    },
    includeNegativeKarma: filters.includeNegativeKarma ?? false,
  };
}

async function loadMatchedDocuments<N extends SearchIndexCollectionName>(collectionName: N, matches: SearchMatch[], context: ResolverContext) {
  const ids = matches.filter(match => match.collectionName === collectionName).map(({ id }) => id);
  return keyBy(await loadViewableDocuments(collectionName, ids, context), "_id");
}

function getSnippet(hit: SearchDocument, { collectionName, closestChunk }: SearchMatch): string | null {
  const field = collectionNameToConfig(collectionName).snippet;
  const keywordSnippet: string | undefined = hit._snippetResult?.[field]?.value;
  if (keywordSnippet) return htmlToTextDefault(keywordSnippet).replace(/\s+/g, " ").trim();
  if (closestChunk === undefined) return null;
  const chunks = embeddingChunks(hit[field]);
  // An edited document can be found by the embeddings of its previous text
  const text = chunks[closestChunk] ?? chunks[0];
  return text ? truncate(text.replace(/\s+/g, " "), { length: semanticSnippetLength, separator: " " }) : null;
}

async function loadResults(matches: SearchMatch[], context: ResolverContext): Promise<PublicSearchResult[]> {
  const [searchDocuments, posts, comments, tags, users, sequences] = await Promise.all([
    loadSearchDocuments(matches, context),
    loadMatchedDocuments("Posts", matches, context),
    loadMatchedDocuments("Comments", matches, context),
    loadMatchedDocuments("Tags", matches, context),
    loadMatchedDocuments("Users", matches, context),
    loadMatchedDocuments("Sequences", matches, context),
  ]);
  const results = matches.map((match): PublicSearchResult | null => {
    const { collectionName, id } = match;
    const hit = match.hit ?? searchDocuments[id];
    if (!hit) return null;
    const shared = { hit, snippet: getSnippet(hit, match) };
    switch (collectionName) {
      case "Posts": return posts[id] ? { type: "posts", post: posts[id], ...shared } : null;
      case "Comments": return comments[id] ? { type: "comments", comment: comments[id], ...shared } : null;
      case "Tags": return tags[id] ? { type: "tags", tag: tags[id], ...shared } : null;
      case "Users": return users[id] ? { type: "users", user: users[id], ...shared } : null;
      case "Sequences": return sequences[id] ? { type: "sequences", sequence: sequences[id], ...shared } : null;
    }
  });
  return filterNonnull(results);
}

/** Moves comments up to the highest one from the same discussion, which is a top-level comment and all of its replies */
function putDiscussionsTogether(results: PublicSearchResult[]): PublicSearchResult[] {
  return Object.values(groupBy(results, ({ comment, hit }) => comment?.topLevelCommentId ?? hit._id)).flat();
}

/** Words like "superintelligence" have as many letters as an ID */
function isWord(text: string): boolean {
  return /^([A-Z]?[a-z]+|[A-Z]+)$/.test(text);
}

/** Says why the text can only be searched for by keyword, if it can't also be by meaning */
function getKeywordOnlyNotice(query: string): string | undefined {
  const reading = readSearch(query);
  if (reading.t === "Advanced") {
    const operators = uniq(filterNonnull(reading.tokens.map(({ type }) => operatorNames[type]))).join(" and ");
    return `Only keywords were used, because of ${operators}. Leave out ${operators} to also search by meaning.`;
  }
  if (reading.t === "Identifier") {
    return "Only keywords were used, because the search is a link. Search for words instead to also search by meaning.";
  }
  if (reading.pastedId && !isWord(reading.pastedId)) {
    return "Only keywords were used, because the search looks like an ID. Search for words instead to also search by meaning.";
  }
  return undefined;
}

function getModeForQuery({ mode, types }: ResolvedSearchFilters, query: string): { mode: SearchMode; notice?: string } {
  if (mode === "keyword") return { mode };
  if (mode === "semantic") {
    const hasOperators = readSearch(query).t === "Advanced";
    return { mode, notice: hasOperators ? "Quotes and operators have no effect in semantic mode." : undefined };
  }
  if (!types.some(canSearchByMeaning)) return { mode: "keyword" };
  const notice = getKeywordOnlyNotice(query);
  return { mode: notice ? "keyword" : "hybrid", notice };
}

export async function runPublicSearch(
  filters: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
  context: ResolverContext,
): Promise<PublicSearchResults> {
  const trimmedQuery = query.trim();
  if (!trimmedQuery || trimmedQuery.length > maxQueryLength) {
    throw searchInputError(`The search text must be between 1 and ${maxQueryLength} characters.`);
  }
  const { mode, notice: modeNotice } = getModeForQuery(filters, trimmedQuery);
  const { rank, maxDepth } = searchModes[mode];
  if (offset + limit > maxDepth) {
    throw searchInputError(`Only the first ${maxDepth} results can be fetched. Narrow the search with filters instead.`);
  }

  const { matches, totalCount, notice = modeNotice } = await rank(filters, { query: trimmedQuery, limit, offset }, context);
  const results = await loadResults(matches, context);
  return { results: mode === "keyword" ? results : putDiscussionsTogether(results), totalCount, notice };
}
