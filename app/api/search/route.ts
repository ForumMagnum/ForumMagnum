import { queryRequestSchema } from "@/lib/search/NativeSearchClient";
import { searchPageParameterNames } from "@/lib/search/searchFilters";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { PublicSearchFilters, PublicSearchResult, resolveSearchFilters, runPublicSearch, searchInputError, SearchResultType } from "@/server/search/publicSearch";
import { runSearchRequest } from "@/server/search/searchRequest";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { GraphQLError } from "graphql";
import type { NextRequest } from "next/server";

const searchTypes = new Map<string, SearchResultType>([
  ["posts", "post"],
  ["comments", "comment"],
  ["tags", "tag"],
  ["users", "user"],
  ["sequences", "sequence"],
]);

const searchParameters = ["search", "query", "type", "author", "tag", "after", "before", "limit", "page"];
// Requests for the HTML search page are rewritten here with their query string
const toleratedParameters = [...searchPageParameterNames, "searchOpen", "format"];

const DEFAULT_RESULTS_PER_TYPE = 5;
const MAX_RESULTS_PER_TYPE = 20;

function parseLimit(value: string | null): number {
  if (!value) return DEFAULT_RESULTS_PER_TYPE;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_RESULTS_PER_TYPE;
  return Math.min(parsed, MAX_RESULTS_PER_TYPE);
}

function parsePage(value: string | null): number {
  if (!value) return 0;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

function parseList(params: URLSearchParams, name: string): string[] {
  return params.getAll(name).flatMap(value => value.split(",")).map(value => value.trim()).filter(value => value);
}

function parseTypes(params: URLSearchParams): SearchResultType[] {
  return parseList(params, "type").map(value => {
    const type = searchTypes.get(value.toLowerCase());
    if (!type) {
      throw searchInputError(`Unknown type "${value}". Valid types: ${[...searchTypes.keys()].join(", ")}.`);
    }
    return type;
  });
}

function parseDate(params: URLSearchParams, name: string): Date | null {
  const value = params.get(name);
  if (!value) return null;
  const date = new Date(value);
  if (!/^\d{4}-\d{2}-\d{2}(T.+)?$/.test(value) || Number.isNaN(date.getTime())) {
    throw searchInputError(`Invalid ${name} date "${value}". Use YYYY-MM-DD or a full ISO 8601 time.`);
  }
  return date;
}

function parseFilters(params: URLSearchParams): PublicSearchFilters {
  return {
    types: parseTypes(params),
    authorSlugs: parseList(params, "author"),
    tagSlugs: parseList(params, "tag"),
    after: parseDate(params, "after"),
    before: parseDate(params, "before"),
  };
}

function isToleratedParameter(name: string): boolean {
  return name.startsWith("utm_") || name.startsWith("search.") || toleratedParameters.includes(name.replace(/\[\d*\]$/, ""));
}

function getIgnoredParameters(params: URLSearchParams): string[] {
  const others = [...new Set(params.keys())].filter(name => !searchParameters.includes(name));
  const unknown = others.filter(name => !isToleratedParameter(name));
  if (unknown.length) {
    throw searchInputError(`Unknown parameter${unknown.length > 1 ? "s" : ""}: ${unknown.join(", ")}. Valid parameters: ${searchParameters.join(", ")}.`);
  }
  return others.filter(name => searchPageParameterNames.includes(name.replace(/\[\d*\]$/, "")));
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

function formatListItem(title: string, markdownUrl: string, details?: string[]): string {
  const safeTitle = escapeMarkdown(title);
  const detailText = details && details.length > 0 ? ` - ${details.join(" | ")}` : "";
  return `- [${safeTitle}](${markdownUrl})${detailText}`;
}

function getResultTitle(hit: SearchDocument, type: SearchResultType): string {
  if (type === "post") return hit.title ?? "Untitled post";
  if (type === "comment") return `Comment on ${hit.postTitle ?? hit.tagName ?? "LessWrong"}`;
  if (type === "tag") return hit.name ?? "Untitled tag";
  if (type === "user") return hit.displayName ?? hit.username ?? hit.slug ?? "User";
  if (type === "sequence") return hit.title ?? "Untitled sequence";
  return hit.title ?? hit.name ?? hit._id;
}

function getResultMarkdownUrl(hit: SearchDocument, type: SearchResultType): string {
  if (type === "post") return `/api/post/${hit._id}`;
  if (type === "comment") return hit.postId
    ? `/api/post/${hit.postSlug ?? hit.postId}/comments/${hit._id}`
    : `/w/${hit.tagSlug}/discussion#${hit._id}`;
  if (type === "tag") return `/api/tag/${hit.slug}`;
  if (type === "user") return `/api/user/${hit.slug}`;
  if (type === "sequence") return `/api/sequence/${hit._id}`;
  return "#";
}

function formatDate(date: string): string {
  return new Date(date).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "Z");
}

function getResultDetails({ hit, type, snippet }: PublicSearchResult): string[] {
  const snippetDetail = snippet ? `snippet: ${truncate(snippet, 220)}` : null;
  if (type === "post") {
    const details = [
      hit.authorDisplayName ? `author: ${hit.authorDisplayName}` : null,
      Number.isFinite(hit.baseScore) ? `karma: ${hit.baseScore}` : null,
      hit.postedAt ? `date: ${formatDate(hit.postedAt)}` : null,
    ];
    return details.filter((value): value is string => !!value);
  }
  if (type === "comment") {
    return filterNonnull([
      hit.authorDisplayName ? `author: ${hit.authorDisplayName}` : null,
      Number.isFinite(hit.baseScore) ? `karma: ${hit.baseScore}` : null,
      hit.postedAt ? `date: ${formatDate(hit.postedAt)}` : null,
      snippetDetail,
    ]);
  }
  if (type === "user") {
    return filterNonnull([
      Number.isFinite(hit.karma) ? `karma: ${hit.karma}` : null,
      snippet ? `bio: ${truncate(snippet, 180)}` : null,
    ]);
  }
  return filterNonnull([snippetDetail]);
}

function getSectionTitle(type: SearchResultType): string {
  if (type === "post") return "Posts";
  if (type === "comment") return "Comments";
  if (type === "tag") return "Wikitags";
  if (type === "user") return "Users";
  return "Sequences";
}

function markdownResponse(markdown: string, status = 200): Response {
  return new Response(markdown, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

async function runMarkdownSearchQuery(
  req: NextRequest,
  searchQuery: string,
  ignoredParameters: string[],
): Promise<Response> {
  const searchParams = req.nextUrl.searchParams;
  const limitPerType = parseLimit(searchParams.get("limit"));
  const page = parsePage(searchParams.get("page"));
  const context = await getContextFromReqAndRes({ req, isSSR: false });
  const filters = await resolveSearchFilters(parseFilters(searchParams), context);

  const sectionResults = await Promise.all(filters.types.map(async (type) => ({
    type,
    ...await runPublicSearch(
      { ...filters, types: [type] },
      { query: searchQuery, limit: limitPerType, offset: page * limitPerType },
      context,
    ),
  })));

  const totalHits = sectionResults.reduce((sum, { totalCount }) => sum + totalCount, 0);
  const activeFilters = ["author", "tag", "after", "before"]
    .flatMap(name => searchParams.getAll(name).map(value => `${name}=${value}`));
  const headerLines = [
    `# Search Results: ${searchQuery}`,
    "",
    `- Query: \`${searchQuery}\``,
    ...(activeFilters.length ? [`- Filters: \`${activeFilters.join("&")}\``] : []),
    ...(ignoredParameters.length ? [`- Ignored parameters: ${ignoredParameters.join(", ")}. These only work on the HTML search page; to filter here, use type, author, tag, after and before.`] : []),
    `- Results across all types: ${totalHits}`,
    `- Per-type page size: ${limitPerType}`,
    `- Page: ${page} (the first page is 0)`,
    `- HTML search page: [/search?search=${encodeURIComponent(searchQuery)}](/search?search=${encodeURIComponent(searchQuery)})`,
    `- Markdown docs/search endpoint: [/api/search](/api/search)`,
    "",
  ];

  const sections = sectionResults.flatMap(({ type, results, totalCount }) => {
    const sectionHeader = [`## ${getSectionTitle(type)} (${totalCount} total)`, ""];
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

  return markdownResponse([...headerLines, ...sections].join("\n"));
}

function getSearchDocumentationResponse(req: NextRequest): Response {
  const urlPrefix = getSiteUrlFromReq(req);
  const markdown = `
# Search API

Use this endpoint to search posts, comments, wikitags, users, and sequences.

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
- \`limit\` (optional): results per type (default ${DEFAULT_RESULTS_PER_TYPE}, max ${MAX_RESULTS_PER_TYPE})
- \`page\` (optional): zero-based page (default 0)

\`type\`, \`author\` and \`tag\` take several values, repeated or separated by commas. Results match any of the authors and any of the tags. An unknown parameter, author or tag is an error (status 400).

## What the filters apply to

| Type | \`author\` | \`tag\` | \`after\` / \`before\` |
| --- | --- | --- | --- |
| posts | author or coauthor | the post's tags | date posted |
| comments | commenter | tags of the post, or the wikitag commented on | date posted |
| tags | not searched | that wikitag itself | date created |
| users | that user | tags on their profile | date joined |
| sequences | creator, or author of a post in it | not searched | date created |

If \`search\` is omitted, this documentation is returned.
`.trim();

  return markdownResponse(markdown);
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
      return markdownResponse(`${e.message}\n\nDocumentation: /api/search`, 400);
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
