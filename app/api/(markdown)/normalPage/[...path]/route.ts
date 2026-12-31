import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import { matchMarkdownPathname } from "@/lib/routeChecks/markdownVersionRoutes";
import { isSearchPageParameter } from "@/lib/search/searchFilters";
import { searchIndexedCollectionNames } from "@/lib/search/searchUtil";
import { applyParamsToPathname } from "@/lib/vendor/react-router/matchPath";
import { findPostByIdOrSlug, getPostAccessDeniedResponse } from "@/server/markdownApi/apiUtil";
import { parseSearchDate, resolveSearchFilters } from "@/server/search/publicSearch";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { GraphQLError } from "graphql";
import pickBy from "lodash/pickBy";
import { type NextRequest, NextResponse } from "next/server";

const commentViewsBySort: Partial<Record<string, CommentsViewName>> = {
  new: "postCommentsNew",
  old: "postCommentsOld",
};

async function getPostPageUrl(req: NextRequest, idOrSlug: string): Promise<URL> {
  const context = await getContextFromReqAndRes({ req });
  const post = await findPostByIdOrSlug(idOrSlug, context);
  const canAccess = post && !(await getPostAccessDeniedResponse(post, context));
  const url = new URL(canAccess ? postGetPageUrl(post) : `/posts/${encodeURIComponent(idOrSlug)}`, req.url);
  url.search = req.nextUrl.search;
  return url;
}

async function getCommentPageUrl(req: NextRequest, idOrSlug: string, commentId: string): Promise<URL> {
  const url = await getPostPageUrl(req, idOrSlug);
  url.searchParams.set("commentId", commentId);
  return url;
}

async function getCommentsSectionUrl(req: NextRequest, idOrSlug: string): Promise<URL> {
  const url = await getPostPageUrl(req, idOrSlug);
  const commentView = commentViewsBySort[url.searchParams.get("sort") ?? ""];
  if (commentView) {
    url.searchParams.set("view", commentView);
  }
  url.hash = "comments";
  return url;
}

function parseList(params: URLSearchParams, name: string): string[] {
  return params.getAll(name).flatMap(value => value.split(",")).map(value => value.trim()).filter(value => value);
}

function formatDateBound(time: number | undefined): string | undefined {
  return time === undefined ? undefined : new Date(time).toISOString();
}

/** The filters of /api/search, as the parameters that the search page has for them */
async function getSearchPageFilters(req: NextRequest): Promise<Record<string, string>> {
  const { searchParams } = req.nextUrl;
  const types = parseList(searchParams, "type").map(type => type.toLowerCase());
  const context = await getContextFromReqAndRes({ req });
  const { params } = await resolveSearchFilters({
    authorSlugs: parseList(searchParams, "author"),
    tagSlugs: parseList(searchParams, "tag"),
    after: parseSearchDate("after", searchParams.get("after")),
    before: parseSearchDate("before", searchParams.get("before")),
  }, context);
  return pickBy({
    kinds: searchIndexedCollectionNames.filter(name => types.includes(name.toLowerCase())).join(","),
    authors: params.authorIds?.join(","),
    tags: params.tagIds?.join(","),
    from: formatDateBound(params.publishedAfter),
    to: formatDateBound(params.publishedBefore),
  }, (value): value is string => !!value);
}

async function getSearchPageUrl(req: NextRequest): Promise<URL> {
  const filters = await getSearchPageFilters(req).catch((e): Record<string, string> => {
    // /api/search answers filters that aren't valid with an error. The search page leaves them out.
    if (e instanceof GraphQLError) return {};
    throw e;
  });
  const pageParams = [...req.nextUrl.searchParams].filter(([name]) => isSearchPageParameter(name));
  const url = new URL("/search", req.url);
  url.search = new URLSearchParams([...pageParams, ...Object.entries(filters)]).toString();
  return url;
}

async function getNormalPageUrl(req: NextRequest, path: string[]): Promise<URL | null> {
  const [section, id, subpage, commentId] = path;
  if (section === "post") {
    if (commentId) return await getCommentPageUrl(req, id, commentId);
    if (subpage) return await getCommentsSectionUrl(req, id);
    return await getPostPageUrl(req, id);
  }
  if (section === "search") {
    return await getSearchPageUrl(req);
  }

  const page = matchMarkdownPathname(`/api/${path.map(encodeURIComponent).join("/")}`);
  if (!page) {
    return null;
  }
  const url = new URL(applyParamsToPathname(page.pagePattern, page.params), req.url);
  for (const [name, value] of req.nextUrl.searchParams) {
    url.searchParams.append(name, value);
  }
  return url;
}

/**
 * Redirects from the address of a Markdown page, without its /api/ prefix, to
 * the normal page for the same thing. Browsers that open a Markdown page's
 * address get here through the middleware.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const url = await getNormalPageUrl(req, path);
  if (!url) {
    return new Response("No page found for this address", { status: 404 });
  }
  // Never cached, so that nothing sends an agent this redirect in place of the Markdown page
  return NextResponse.redirect(url, {
    status: 307,
    headers: {
      "Cache-Control": "private, no-store",
      "Vary": "Sec-Fetch-Dest",
    },
  });
}
