import { queryRequestSchema } from "@/lib/search/NativeSearchClient";
import { isSearchPageParameter } from "@/lib/search/searchFilters";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { parseSearchDate, PublicSearchFilters, PublicSearchResult, resolveSearchFilters, runPublicSearch, searchInputError, SearchResultType, searchResultTypes } from "@/server/search/publicSearch";
import { runSearchRequest } from "@/server/search/searchRequest";
import { createMarkdownResponse, parsePageParam } from "@/server/markdownApi/apiUtil";
import { formatMarkdownDate } from "@/server/markdownComponents/MarkdownDate";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { GraphQLError } from "graphql";
import type { NextRequest } from "next/server";

const searchParameters = ["search", "query", "type", "author", "tag", "after", "before", "includeNegativeKarma", "limit", "page"];

interface ResultLimits {
  default: number;
  max: number;
}

const combinedSearchLimits: ResultLimits = { default: 30, max: 100 };
const keywordSearchLimits: ResultLimits = { default: 5, max: 20 };

const resultLimits: Record<SearchResultType, ResultLimits> = {
  posts: combinedSearchLimits,
  comments: combinedSearchLimits,
  tags: keywordSearchLimits,
  users: keywordSearchLimits,
  sequences: keywordSearchLimits,
};

function parseLimit(value: string | null, limits: ResultLimits): number {
  if (!value) return limits.default;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return limits.default;
  return Math.min(parsed, limits.max);
}

function parseBoolean(params: URLSearchParams, name: string): boolean {
  const value = params.get(name);
  if (value && !["true", "false"].includes(value)) {
    throw searchInputError(`Invalid ${name} "${value}". Use true or false.`);
  }
  return value === "true";
}

function parseList(params: URLSearchParams, name: string): string[] {
  return params.getAll(name).flatMap(value => value.split(",")).map(value => value.trim()).filter(value => value);
}

function parseTypes(params: URLSearchParams): SearchResultType[] {
  return parseList(params, "type").map(value => {
    const type = searchResultTypes.find(resultType => resultType === value.toLowerCase());
    if (!type) {
      throw searchInputError(`Unknown type "${value}". Valid types: ${searchResultTypes.join(", ")}.`);
    }
    return type;
  });
}

function parseFilters(params: URLSearchParams): PublicSearchFilters {
  return {
    types: parseTypes(params),
    authorSlugs: parseList(params, "author"),
    tagSlugs: parseList(params, "tag"),
    after: parseSearchDate("after", params.get("after")),
    before: parseSearchDate("before", params.get("before")),
    includeNegativeKarma: parseBoolean(params, "includeNegativeKarma"),
  };
}

function isToleratedParameter(name: string): boolean {
  return isSearchPageParameter(name)
    || ["searchOpen", "format"].includes(name)
    || name.startsWith("search.")
    || name.startsWith("utm_");
}

function getIgnoredParameters(params: URLSearchParams): string[] {
  const others = [...new Set(params.keys())].filter(name => !searchParameters.includes(name));
  const unknown = others.filter(name => !isToleratedParameter(name));
  if (unknown.length) {
    throw searchInputError(`Unknown parameter${unknown.length > 1 ? "s" : ""}: ${unknown.join(", ")}. Valid parameters: ${searchParameters.join(", ")}.`);
  }
  return others.filter(isSearchPageParameter);
}

function trimAndCollapseWhitespace(value: string): string {
  return value.replaceAll(/\s+/g, " ").trim();
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trimEnd()}...`;
}

function escapeMarkdown(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");
}

function formatListItem(title: string, markdownUrl: string | null, details?: string[]): string {
  const safeTitle = escapeMarkdown(title);
  const detailText = details && details.length > 0 ? ` - ${details.join(" | ")}` : "";
  const linkedTitle = markdownUrl ? `[${safeTitle}](${markdownUrl})` : safeTitle;
  return `- ${linkedTitle}${detailText}`;
}

function getResultTitle(hit: SearchDocument, type: SearchResultType): string {
  if (type === "posts") return hit.title ?? "Untitled post";
  if (type === "comments") return `Comment on ${hit.postTitle ?? hit.tagName ?? "LessWrong"}`;
  if (type === "tags") return hit.name ?? "Untitled tag";
  if (type === "users") return hit.displayName ?? hit.username ?? hit.slug ?? "User";
  if (type === "sequences") return hit.title ?? "Untitled sequence";
  return hit.title ?? hit.name ?? hit._id;
}

function getResultMarkdownUrl(hit: SearchDocument, type: SearchResultType): string | null {
  if (type === "posts") return `/api/post/${hit._id}`;
  if (type === "comments") {
    const postExists = typeof hit.postSlug === "string";
    if (postExists) return `/api/post/${hit.postSlug || hit.postId}/comments/${hit._id}`;
    if (hit.tagSlug) return `/w/${hit.tagSlug}/discussion#${hit._id}`;
    return null;
  }
  if (type === "tags") return `/api/tag/${hit.slug}`;
  if (type === "users") return `/api/user/${hit.slug}`;
  return `/api/sequence/${hit._id}`;
}

function getResultDetails({ hit, type, snippet }: PublicSearchResult): string[] {
  const snippetDetail = snippet ? `snippet: ${truncate(snippet, 220)}` : null;
  if (type === "posts") {
    const details = [
      hit.authorDisplayName ? `author: ${hit.authorDisplayName}` : null,
      Number.isFinite(hit.baseScore) ? `karma: ${hit.baseScore}` : null,
      hit.postedAt ? `date: ${formatMarkdownDate(hit.postedAt)}` : null,
    ];
    return details.filter((value): value is string => !!value);
  }
  if (type === "comments") {
    return filterNonnull([
      hit.authorDisplayName ? `author: ${hit.authorDisplayName}` : null,
      Number.isFinite(hit.baseScore) ? `karma: ${hit.baseScore}` : null,
      hit.postedAt ? `date: ${formatMarkdownDate(hit.postedAt)}` : null,
      snippetDetail,
    ]);
  }
  if (type === "users") {
    return filterNonnull([
      Number.isFinite(hit.karma) ? `karma: ${hit.karma}` : null,
      snippet ? `bio: ${truncate(snippet, 180)}` : null,
    ]);
  }
  return filterNonnull([snippetDetail]);
}

function getSectionTitle(type: SearchResultType): string {
  if (type === "posts") return "Posts";
  if (type === "comments") return "Comments";
  if (type === "tags") return "Wikitags";
  if (type === "users") return "Users";
  return "Sequences";
}

async function runMarkdownSearchQuery(
  req: NextRequest,
  searchQuery: string,
  ignoredParameters: string[],
): Promise<Response> {
  const searchParams = req.nextUrl.searchParams;
  const page = parsePageParam(searchParams.get("page"));
  const context = await getContextFromReqAndRes({ req, isSSR: false });
  const filters = await resolveSearchFilters(parseFilters(searchParams), context);

  const sectionResults = await Promise.all(filters.types.map(async (type) => {
    const limit = parseLimit(searchParams.get("limit"), resultLimits[type]);
    const searchPage = { query: searchQuery, limit, offset: page * limit };
    return { type, limit, ...await runPublicSearch({ ...filters, types: [type] }, searchPage, context) };
  }));

  const totalHits = sectionResults.reduce((sum, { totalCount }) => sum + totalCount, 0);
  const activeFilters = ["author", "tag", "after", "before", "includeNegativeKarma"]
    .flatMap(name => searchParams.getAll(name).map(value => `${name}=${value}`));
  const headerLines = [
    `# Search Results: ${searchQuery}`,
    "",
    `- Query: \`${searchQuery}\``,
    ...(activeFilters.length ? [`- Filters: \`${activeFilters.join("&")}\``] : []),
    ...(ignoredParameters.length ? [`- Ignored parameters: ${ignoredParameters.join(", ")}. These only work on the HTML search page; to filter here, use type, author, tag, after and before.`] : []),
    ...(sectionResults.some(({ semanticSearchFailed }) => semanticSearchFailed) ? ["- Search by meaning isn't working right now, so these are keyword results only."] : []),
    `- Keyword matches across all types: ${totalHits}`,
    `- Per-type page size: ${sectionResults.map(({ type, limit }) => `${type} ${limit}`).join(", ")}`,
    `- Page: ${page} (the first page is 0)`,
    `- HTML search page: [/search?search=${encodeURIComponent(searchQuery)}](/search?search=${encodeURIComponent(searchQuery)})`,
    `- Markdown docs/search endpoint: [/api/search](/api/search)`,
    "",
  ];

  const sections = sectionResults.flatMap(({ type, results, totalCount }) => {
    const sectionHeader = [`## ${getSectionTitle(type)} (${totalCount} keyword matches)`, ""];
    if (results.length === 0) {
      return [...sectionHeader, "_No results._", ""];
    }
    const formattedHits = results.map((result) => formatListItem(
      getResultTitle(result.hit, type),
      getResultMarkdownUrl(result.hit, type),
      getResultDetails(result),
    ));
    return [...sectionHeader, ...formattedHits, ""];
  });

  return createMarkdownResponse([...headerLines, ...sections].join("\n"));
}

function getSearchDocumentationResponse(req: NextRequest): Response {
  const urlPrefix = getSiteUrlFromReq(req);
  const markdown = `
# Search API

Use this endpoint to search posts, comments, wikitags, users, and sequences.

Posts and comments are found by keyword and by meaning, merged into one ranking for each type. Posts whose title or author contains every word of the search come first, if there are only a few. Wikitags, users and sequences are found by keyword only.

Describe what you're looking for in a few words or a sentence, and search again with different wording if needed. For posts and comments with an exact phrase, put it in double quotes, which turns off searching by meaning.

## Usage

- Markdown endpoint: \`/api/search\`
- HTML search page: \`/search\`
- Query parameter: \`?search=some%20keywords\`

Examples:

- \`${urlPrefix}/api/search?search=decision%20theory\`
- \`${urlPrefix}/api/search?search=corrigibility&type=posts,comments&author=paulfchristiano&after=2018-01-01\`
- \`${urlPrefix}/search?search=decision%20theory\` (rewrites to markdown when markdown is requested)

## Parameters

- \`search\` (required for results): search text. \`query\` also works.
- \`type\` (optional): any of \`posts\`, \`comments\`, \`tags\` (wikitags), \`users\`, \`sequences\`. Default: all.
- \`author\` (optional): author slug, from the profile URL \`/users/{slug}\`
- \`tag\` (optional): wikitag slug, from the wikitag URL \`/w/{slug}\`
- \`after\`, \`before\` (optional): dates as \`YYYY-MM-DD\` or a full ISO 8601 time, in UTC. \`after\` includes the date given, \`before\` does not.
- \`includeNegativeKarma\` (optional): \`true\` to include posts with negative karma, which are left out by default
- \`limit\` (optional): results per type. Default ${combinedSearchLimits.default} for posts and comments (max ${combinedSearchLimits.max}), and ${keywordSearchLimits.default} for other types (max ${keywordSearchLimits.max})
- \`page\` (optional): zero-based page (default 0)

\`type\`, \`author\` and \`tag\` take several values, repeated or separated by commas. Results match any of the authors and any of the tags. An unknown parameter, author or tag is an error (status 400).

## What the filters apply to

| Type | \`author\` | \`tag\` | \`after\` / \`before\` |
| --- | --- | --- | --- |
| posts | author or coauthor | the post's tags | date posted |
| comments | commenter | tags of the post, or the wikitag commented on | date posted |
| tags | not searched | that wikitag itself | date created |
| users | that user | not searched | date joined |
| sequences | creator, or author of a post in it | not searched | date created |

If \`search\` is omitted, this documentation is returned.
`.trim();

  return createMarkdownResponse(markdown);
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const searchQuery = trimAndCollapseWhitespace(searchParams.get("search") ?? searchParams.get("query") ?? "");
  try {
    const ignoredParameters = getIgnoredParameters(searchParams);
    if (!searchQuery) {
      return getSearchDocumentationResponse(req);
    }
    return await runMarkdownSearchQuery(req, searchQuery, ignoredParameters);
  } catch (e) {
    if (e instanceof GraphQLError) {
      return createMarkdownResponse(`${e.message}\n\nDocumentation: /api/search`, 400);
    }
    throw e;
  }
}

export async function POST(req: NextRequest) {
  const parsedBody = queryRequestSchema.safeParse(await req.json());
  if (!parsedBody.success) {
    return new Response("Expected an array of queries or an object with options", { status: 400 });
  }

  return await runSearchRequest(parsedBody.data);
}
