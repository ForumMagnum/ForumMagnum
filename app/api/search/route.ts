import { queryRequestSchema } from "@/lib/search/NativeSearchClient";
import { isSearchPageParameter } from "@/lib/search/searchFilters";
import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { parseSearchDate, parseSearchMode, PublicSearchFilters, resolveSearchFilters, runPublicSearch, searchInputError, SearchResultType, searchResultTypes } from "@/server/search/publicSearch";
import { mainResultLimits, otherResultLimits, type SearchResultLimits } from "@/server/search/publicSearchLimits";
import { semanticSearchUnavailableCode } from "@/server/search/publicSearchRanking";
import { runSearchRequest } from "@/server/search/searchRequest";
import { createMarkdownResponse, parsePageParam } from "@/server/markdownApi/apiUtil";
import { formatSearchResults, trimAndCollapseWhitespace } from "@/server/markdownApi/searchResultsMarkdown";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { GraphQLError } from "graphql";
import sumBy from "lodash/sumBy";
import uniq from "lodash/uniq";
import type { NextRequest } from "next/server";

const filterParameters = ["author", "tag", "after", "before", "includeNegativeKarma", "excludeAuthor", "excludeTag", "excludePostAndComments", "excludeCommentAndReplies"];
const searchParameters = ["search", "query", "type", ...filterParameters, "mode", "limit", "page"];

const resultLimits: Record<SearchResultType, SearchResultLimits> = {
  posts: mainResultLimits,
  comments: mainResultLimits,
  tags: otherResultLimits,
  users: otherResultLimits,
  sequences: otherResultLimits,
};

function parseLimit(value: string | null, limits: SearchResultLimits): number {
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
    mode: parseSearchMode(params.get("mode") || "hybrid"),
    types: parseTypes(params),
    authorSlugs: parseList(params, "author"),
    tagSlugs: parseList(params, "tag"),
    after: parseSearchDate("after", params.get("after")),
    before: parseSearchDate("before", params.get("before")),
    includeNegativeKarma: parseBoolean(params, "includeNegativeKarma"),
    excludeAuthorSlugs: parseList(params, "excludeAuthor"),
    excludeTagSlugs: parseList(params, "excludeTag"),
    excludePostsAndComments: parseList(params, "excludePostAndComments"),
    excludeCommentsAndReplies: parseList(params, "excludeCommentAndReplies"),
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

async function runMarkdownSearchQuery(
  req: NextRequest,
  searchQuery: string,
  ignoredParameters: string[],
): Promise<Response> {
  const searchParams = req.nextUrl.searchParams;
  const page = parsePageParam(searchParams.get("page"));
  const context = await getContextFromReqAndRes({ req, isSSR: false });
  const filters = await resolveSearchFilters(parseFilters(searchParams), context);

  const sections = await Promise.all(filters.types.map(async (type) => {
    const limit = parseLimit(searchParams.get("limit"), resultLimits[type]);
    const searchPage = { query: searchQuery, limit, offset: page * limit };
    return { type, limit, ...await runPublicSearch({ ...filters, types: [type] }, searchPage, context) };
  }));

  const activeFilters = filterParameters
    .flatMap(name => searchParams.getAll(name).map(value => `${name}=${value}`));
  const summary = [
    `- Mode: ${filters.mode}`,
    ...uniq(filterNonnull(sections.map(({ notice }) => notice))).map(notice => `- ${notice}`),
    ...(activeFilters.length ? [`- Filters: \`${activeFilters.join("&")}\``] : []),
    ...(ignoredParameters.length ? [`- Ignored parameters: ${ignoredParameters.join(", ")}. These only work on the HTML search page; to filter here, use type, author, tag, after and before.`] : []),
    ...(filters.types.includes("posts") && !filters.includeNegativeKarma ? ["- Posts with negative karma are left out. Add includeNegativeKarma=true to include them."] : []),
    ...(filters.mode === "semantic" ? [] : [`- Keyword matches across all types: ${sumBy(sections, ({ totalCount }) => totalCount ?? 0)}`]),
    `- Per-type page size: ${sections.map(({ type, limit }) => `${type} ${limit}`).join(", ")}`,
  ];
  return createMarkdownResponse(formatSearchResults({ query: searchQuery, summary, page, sections, countLabel: "keyword matches" }));
}

function getSearchDocumentationResponse(req: NextRequest): Response {
  const urlPrefix = getSiteUrlFromReq(req);
  const markdown = `
# Search API

Use this endpoint to search posts, comments, wikitags, users, and sequences.

There are three modes:

- \`hybrid\` (the default) finds posts, comments and wikitags by keyword and by meaning, merged into one ranking for each type. Posts whose title or author contains every word of the search come first, if there are only a few. Quoted phrases, \`-word\`, \`author:\`, \`tag:\` and pasted links use keywords only.
- \`keyword\` finds everything by keyword only.
- \`semantic\` finds posts, comments and wikitags by meaning only. Quotes and operators don't work in this mode.

Users and sequences are always found by keyword, so semantic mode can't search for them.

Describe what you're looking for in a few words or a sentence, and search again with different wording if needed. For an exact phrase, use hybrid or keyword mode and put it in double quotes.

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
- \`mode\` (optional): \`hybrid\`, \`keyword\` or \`semantic\`. Default: \`hybrid\`.
- \`type\` (optional): any of \`posts\`, \`comments\`, \`tags\` (wikitags), \`users\`, \`sequences\`. Default: all.
- \`author\` (optional): author slug, from the profile URL \`/users/{slug}\`
- \`tag\` (optional): wikitag slug, from the wikitag URL \`/w/{slug}\`
- \`after\`, \`before\` (optional): dates as \`YYYY-MM-DD\` or a full ISO 8601 time, in UTC. \`after\` includes the date given, \`before\` does not.
- \`includeNegativeKarma\` (optional): \`true\` to include posts with negative karma, which are left out by default
- \`excludeAuthor\` (optional): author slug. Leaves out their posts, including ones they coauthored, and their comments.
- \`excludeTag\` (optional): wikitag slug. Leaves out posts with the tag, comments on those posts, comments on the wikitag, and the wikitag itself.
- \`excludePostAndComments\` (optional): post ID, from the post's URL \`/posts/{id}/{slug}\`. Leaves out the post and all comments on it.
- \`excludeCommentAndReplies\` (optional): comment ID. Leaves out the comment and every reply under it, at any depth.
- \`limit\` (optional): results per type. Default ${mainResultLimits.default} for posts and comments (max ${mainResultLimits.max}), and ${otherResultLimits.default} for other types (max ${otherResultLimits.max})
- \`page\` (optional): zero-based page (default 0)

\`type\`, \`author\`, \`tag\` and the \`exclude\` parameters take several values, repeated or separated by commas. Results match any of the authors and any of the tags, and nothing that is excluded. An unknown parameter, author, tag, post or comment is an error (status 400).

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
      const status = e.extensions.code === semanticSearchUnavailableCode ? 503 : 400;
      return createMarkdownResponse(`${e.message}\n\nDocumentation: /api/search`, status);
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
