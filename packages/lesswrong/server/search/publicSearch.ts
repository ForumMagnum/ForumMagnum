import { GraphQLError } from "graphql";
import keyBy from "lodash/keyBy";
import { loadByIds } from "@/lib/loaders";
import { maxSearchFilterIds, type SearchFilterParams } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import { accessFilterMultiple } from "@/lib/utils/schemaUtils";
import { filterNonnull, TupleSet, UnionOf } from "@/lib/utils/typeGuardUtils";
import { indexNameToConfig } from "@/server/search/elastic/ElasticConfig";
import { getSearchService } from "@/server/search/searchRequest";
import { htmlToTextDefault } from "@/lib/htmlToText";

export const searchResultTypes = new TupleSet(["post", "comment", "tag", "user", "sequence"] as const);
export type SearchResultType = UnionOf<typeof searchResultTypes>;

const maxQueryLength = 1000;
// Elasticsearch refuses to page past this many results
const maxSearchDepth = 10_000;

const indexNames: Record<SearchResultType, string> = {
  post: "posts",
  comment: "comments",
  tag: "tags",
  user: "users",
  sequence: "sequences",
};

export interface PublicSearchFilters {
  types?: SearchResultType[] | null;
  authorSlugs?: string[] | null;
  tagSlugs?: string[] | null;
  after?: Date | null;
  before?: Date | null;
}

export interface ResolvedSearchFilters {
  types: SearchResultType[];
  params: SearchFilterParams;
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

export interface PublicSearchResults {
  results: PublicSearchResult[];
  totalCount: number;
}

export function searchInputError(message: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT", noSentryCapture: true } });
}

export function parseSearchDate(name: string, value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  if (!/^\d{4}-\d{2}-\d{2}(T.+)?$/.test(value) || Number.isNaN(date.getTime())) {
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

async function getTagId(slug: string, { Tags }: ResolverContext): Promise<string> {
  const tag = await Tags.findOne({ slug, deleted: false }) ?? await Tags.findOne({ oldSlugs: slug, deleted: false });
  if (!tag) {
    throw searchInputError(`Unknown tag "${slug}". Use the slug from the wikitag's URL, /w/{slug}.`);
  }
  return tag._id;
}

/**
 * Wikitags have no author and sequences have no tags, so those filters could
 * only ever return nothing for them.
 */
function getSearchableTypes({ types, authorSlugs, tagSlugs }: PublicSearchFilters): SearchResultType[] {
  const unsupported: { type: SearchResultType, filter: string }[] = [
    ...(authorSlugs?.length ? [{ type: "tag" as const, filter: "author" }] : []),
    ...(tagSlugs?.length ? [{ type: "sequence" as const, filter: "tag" }] : []),
  ];
  const conflict = unsupported.find(({ type }) => types?.includes(type));
  if (conflict) {
    throw searchInputError(`The ${conflict.filter} filter can't be used when searching for the ${conflict.type} type.`);
  }
  return [...(types?.length ? new Set(types) : searchResultTypes)]
    .filter(type => !unsupported.some(entry => entry.type === type));
}

export async function resolveSearchFilters(filters: PublicSearchFilters, context: ResolverContext): Promise<ResolvedSearchFilters> {
  const { authorSlugs, tagSlugs, after, before } = filters;
  if (Math.max(authorSlugs?.length ?? 0, tagSlugs?.length ?? 0) > maxSearchFilterIds) {
    throw searchInputError(`At most ${maxSearchFilterIds} authors and ${maxSearchFilterIds} tags can be given.`);
  }
  if (after && before && after >= before) {
    throw searchInputError("The after date must be earlier than the before date.");
  }
  const types = getSearchableTypes(filters);
  const [authorIds, tagIds] = await Promise.all([
    Promise.all((authorSlugs ?? []).map(slug => getAuthorId(slug, context))),
    Promise.all((tagSlugs ?? []).map(slug => getTagId(slug, context))),
  ]);
  return {
    types,
    params: {
      authorIds,
      tagIds,
      publishedAfter: after?.getTime(),
      publishedBefore: before ? before.getTime() - 1 : undefined,
      af: context.forumType === "AlignmentForum" ? true : undefined,
    },
  };
}

async function loadVisibleDocuments<N extends SearchIndexCollectionName>(collectionName: N, hits: SearchDocument[], context: ResolverContext) {
  const ids = hits.filter(hit => hit._index === collectionName.toLowerCase()).map(hit => hit._id);
  const documents = await loadByIds(context, collectionName, ids);
  return keyBy(await accessFilterMultiple(context.currentUser, collectionName, documents, context), "_id");
}

function getSnippet(hit: SearchDocument): string | null {
  const snippet: string | undefined = hit._snippetResult?.[indexNameToConfig(hit._index).snippet]?.value;
  return snippet ? htmlToTextDefault(snippet).replace(/\s+/g, " ").trim() : null;
}

export async function runPublicSearch(
  { types, params }: ResolvedSearchFilters,
  { query, limit, offset }: PublicSearchPage,
  context: ResolverContext,
): Promise<PublicSearchResults> {
  const trimmedQuery = query.trim();
  if (!trimmedQuery || trimmedQuery.length > maxQueryLength) {
    throw searchInputError(`The search text must be between 1 and ${maxQueryLength} characters.`);
  }
  if (offset + limit > maxSearchDepth) {
    throw searchInputError(`Only the first ${maxSearchDepth} results can be fetched. Narrow the search with filters instead.`);
  }

  const { hits, nbHits } = await getSearchService().runUnifiedQuery({
    indexName: types.map(type => indexNames[type]).join(","),
    params: { ...params, query: trimmedQuery, hitsPerPage: limit, highlightPreTag: "", highlightPostTag: "" },
  }, { offset });

  const [posts, comments, tags, users, sequences] = await Promise.all([
    loadVisibleDocuments("Posts", hits, context),
    loadVisibleDocuments("Comments", hits, context),
    loadVisibleDocuments("Tags", hits, context),
    loadVisibleDocuments("Users", hits, context),
    loadVisibleDocuments("Sequences", hits, context),
  ]);
  const results = hits.map((hit): PublicSearchResult | null => {
    const id = hit._id;
    const shared = { hit, snippet: getSnippet(hit) };
    switch (hit._index) {
      case "posts": return posts[id] ? { type: "post", post: posts[id], ...shared } : null;
      case "comments": return comments[id] ? { type: "comment", comment: comments[id], ...shared } : null;
      case "tags": return tags[id] ? { type: "tag", tag: tags[id], ...shared } : null;
      case "users": return users[id] ? { type: "user", user: users[id], ...shared } : null;
      case "sequences": return sequences[id] ? { type: "sequence", sequence: sequences[id], ...shared } : null;
      default: return null;
    }
  });
  return { results: filterNonnull(results), totalCount: nbHits };
}
