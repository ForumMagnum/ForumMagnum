import { MiddlewareConfig, NextRequest, NextResponse } from 'next/server'
import { randomId } from './packages/lesswrong/lib/random';
import { getMarkdownPathname, matchMarkdownPathname } from './packages/lesswrong/lib/routeChecks/markdownVersionRoutes';
import { STATUS_CODE_LOOPBACK_HEADER, findStatusCodeInStream, fixLoopbackUrl } from './packages/lesswrong/lib/routeChecks/statusCodeLoopback';
import { buildCachedPostPath, getCacheablePostPagePath } from './packages/lesswrong/lib/postPageCache/cachedPostRoute';
import { postPageCacheConfig } from './packages/lesswrong/lib/postPageCache/config';
import { getLegacyWikiRedirectUrl } from './packages/lesswrong/lib/routeChecks/legacyWikiRedirects';

// These need to be defined here instead of imported from @/lib/cookies/cookies
// because that import chain contains a transitive import of lodash, which
// causes the proxy build to fail (lodash contains some "Dynamic Code Evaluation"
// somewhere).
export const CLIENT_ID_COOKIE = 'clientId';
export const CLIENT_ID_NEW_COOKIE = 'clientIdUnset';

function urlIsAbsolute(url: string): boolean {
  // Check if the URL starts with a protocol (http:, https:, ftp:, etc.)
  // or with double slashes (//) which indicates protocol-relative URL
  return /^([a-z][a-z\d+\-.]*:)?\/\//i.test(url);
}

/**
 * Nextjs proxy. Because nextjs only allows a single proxy function,
 * this is four middlewares jammed into one: One for canonicalizing the
 * capitalization of route names, one for assigning a clientId cookie to clients
 * that don't have one, one that handles http status codes and redirects, and
 * one that sends people who open a Markdown page's address to the normal page.
 *
 * Handling of http status codes is a terrible hack where we look for the
 * <StatusCodeSetter> component, and delay forwarding the response to the client
 * until we've seen it. StatusCodeSetter is in <RouteRoot> unless you pass it
 * the delayedStatusCode prop, in which case you're responsible for ensuring
 * that <StatusCodeSetter> appears in the DOM (ideally after the smallest-
 * possible amount of loading).
 */
export async function middleware(request: NextRequest) {
  const legacyWikiRedirectUrl = getLegacyWikiRedirectUrl(request);
  if (legacyWikiRedirectUrl) {
    return NextResponse.redirect(legacyWikiRedirectUrl, 301);
  }

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return getNormalPageRewriteResponse(request) ?? NextResponse.next();
  }

  const clientIdCookie = request.cookies.get(CLIENT_ID_COOKIE);
  const addedClientId = clientIdCookie ? null : randomId();
  const requestPathHasMarkdownVersion = !!getMarkdownPathname(request.nextUrl.pathname);
  
  const isForwarded = request.headers.get(STATUS_CODE_LOOPBACK_HEADER);
  if (isForwarded) {
    return NextResponse.next();
  }
  
  const markdownNegotiation = getMarkdownNegotiationMode(request);
  if (markdownNegotiation) {
    const markdownRewrite = getMarkdownRewriteResponse(request, addedClientId);
    if (markdownRewrite) {
      return markdownRewrite;
    }
    if (markdownNegotiation === "explicit") {
      const markdownUnavailableRewrite = getMarkdownUnavailableRewriteResponse(request, addedClientId);
      if (markdownUnavailableRewrite) {
        return markdownUnavailableRewrite;
      }
    }
  }

  if (postPageCacheConfig.htmlCacheEnabled) {
    const cachedPostResponse = getCachedPostRewriteResponse(request, addedClientId);
    if (cachedPostResponse) {
      return cachedPostResponse;
    }
  }

  if (shouldProxyForStatusCode(request)) {
    const forwardedHeaders = new Headers(request.headers);
    forwardedHeaders.set(STATUS_CODE_LOOPBACK_HEADER, "true");
    
    const forwardUrl = request.nextUrl.href;
    const fixedForwardedUrl = fixLoopbackUrl(forwardUrl);
    const forwardedFetchResponse = await fetch(
      fixedForwardedUrl,
      {
        headers: addedClientId ? addClientIdToRequestHeaders(forwardedHeaders, addedClientId) : forwardedHeaders,
        method: request.method,
        redirect: 'manual',
        referrer: request.referrer,
        mode: request.mode,
        body: request.body,
      }
    );
    
    const originalBody = forwardedFetchResponse.body;
    if (!originalBody) {
      if (requestPathHasMarkdownVersion) {
        const nextResponse = new NextResponse(null, { headers: forwardedFetchResponse.headers, status: forwardedFetchResponse.status });
        addVaryHeader(nextResponse, "accept");
        return nextResponse;
      }
      return forwardedFetchResponse;
    }
    const [statusCodeFinderStream, responseStream] = originalBody.tee();
    const statusFromStream = await findStatusCodeInStream(statusCodeFinderStream);
  
    if (statusFromStream?.redirectTarget) {
      const {status, redirectTarget} = statusFromStream;
      if (urlIsAbsolute(redirectTarget)) {
        return NextResponse.redirect(redirectTarget, status);
      } else {
        return NextResponse.redirect(new URL(redirectTarget, request.url), status);
      }
    } else {
      const status = statusFromStream ? statusFromStream.status : forwardedFetchResponse.status;
  
      const nextResponse = new NextResponse(responseStream, { headers: forwardedFetchResponse.headers, status });
      if (requestPathHasMarkdownVersion) {
        addVaryHeader(nextResponse, "accept");
      }
      if (addedClientId) {
        return addClientIdToResponseHeaders(nextResponse, addedClientId);
      }
      return nextResponse;
    }
  } else {
    if (addedClientId) {
      addClientIdToRequest(request, addedClientId);
    }
    const nextResponse = NextResponse.next();
    if (requestPathHasMarkdownVersion) {
      addVaryHeader(nextResponse, "accept");
    }
    if (addedClientId) {
      addClientIdToResponseHeaders(nextResponse, addedClientId);
    }
    return nextResponse;
  }
}

type MarkdownNegotiationMode = "explicit" | "default";

/**
 * Routes that should default to returning markdown when the client doesn't
 * send an Accept header (e.g. bare `curl` or programmatic fetches by AI
 * agents). A wildcard-only or HTML-preferring Accept header still gets HTML.
 */
const markdownDefaultPathnames = new Set(["/editPost"]);

function isClaudeUser(request: NextRequest): boolean {
  return !!request.headers.get("user-agent")?.includes("Claude-User");
}

function defaultsToMarkdown(request: NextRequest): boolean {
  return markdownDefaultPathnames.has(request.nextUrl.pathname) || isClaudeUser(request);
}

interface ParsedAcceptRange {
  mediaType: string
  mediaSubtype: string
  q: number
  index: number
}

function parseAcceptHeader(acceptHeader: string): ParsedAcceptRange[] {
  return acceptHeader
    .split(",")
    .map((rawPart, index) => ({ rawPart: rawPart.trim(), index }))
    .filter(({ rawPart }) => rawPart.length > 0)
    .map(({ rawPart, index }) => {
      const [mediaTypePart, ...params] = rawPart.split(";").map((part) => part.trim());
      const [mediaType = "*", mediaSubtype = "*"] = mediaTypePart.toLowerCase().split("/");
      const qParam = params.find((part) => part.toLowerCase().startsWith("q="));
      const parsedQ = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
      const q = Number.isFinite(parsedQ) ? Math.min(Math.max(parsedQ, 0), 1) : 1;
      return { mediaType, mediaSubtype, q, index };
    });
}

function acceptsMediaRange(range: ParsedAcceptRange, mediaType: string, mediaSubtype: string): boolean {
  const typeMatches = range.mediaType === "*" || range.mediaType === mediaType;
  const subtypeMatches = range.mediaSubtype === "*" || range.mediaSubtype === mediaSubtype;
  return typeMatches && subtypeMatches;
}

function getRangeSpecificity(range: ParsedAcceptRange): number {
  if (range.mediaType === "*" && range.mediaSubtype === "*") {
    return 0;
  }
  if (range.mediaSubtype === "*") {
    return 1;
  }
  return 2;
}

function getEffectiveQForMediaType(ranges: ParsedAcceptRange[], mediaTypeWithSubtype: string): number {
  const [mediaType, mediaSubtype] = mediaTypeWithSubtype.split("/");
  const matchingRanges = ranges.filter((range) => acceptsMediaRange(range, mediaType, mediaSubtype));
  if (matchingRanges.length === 0) {
    return 0;
  }
  matchingRanges.sort((a, b) => {
    const specificityDelta = getRangeSpecificity(b) - getRangeSpecificity(a);
    if (specificityDelta !== 0) {
      return specificityDelta;
    }
    return a.index - b.index;
  });
  return matchingRanges[0].q;
}

/** Claude Code's fetch tool gives markdown and HTML equal weight, but lists markdown first. */
function listsMarkdownBeforeHtml(ranges: ParsedAcceptRange[]): boolean {
  const markdownIndex = ranges.findIndex((range) => range.mediaType === "text" && range.mediaSubtype === "markdown" && range.q > 0);
  const htmlIndex = ranges.findIndex((range) => range.mediaType === "text" && range.mediaSubtype === "html");
  return markdownIndex >= 0 && (htmlIndex < 0 || markdownIndex < htmlIndex);
}

function getMarkdownNegotiationMode(request: NextRequest): MarkdownNegotiationMode | null {
  const formatOverride = request.nextUrl.searchParams.get("format")?.toLowerCase();
  if (formatOverride === "markdown" || formatOverride === "md") {
    return "explicit";
  }
  if (formatOverride === "html") {
    return null;
  }

  const acceptHeader = request.headers.get("accept")?.toLowerCase() ?? "";
  if (!acceptHeader.trim()) {
    return defaultsToMarkdown(request) ? "default" : null;
  }

  const parsedRanges = parseAcceptHeader(acceptHeader);
  const markdownPreference = Math.max(
    getEffectiveQForMediaType(parsedRanges, "text/markdown"),
    getEffectiveQForMediaType(parsedRanges, "text/plain")
  );
  const htmlPreference = Math.max(
    getEffectiveQForMediaType(parsedRanges, "text/html"),
    getEffectiveQForMediaType(parsedRanges, "application/xhtml+xml")
  );

  // For ambiguous or wildcard-only requests, default to HTML…
  if (markdownPreference > 0 && markdownPreference > htmlPreference) {
    return htmlPreference > 0 ? "default" : "explicit";
  }
  if (listsMarkdownBeforeHtml(parsedRanges) && markdownPreference === htmlPreference) {
    return "default";
  }
  // …unless this route or client defaults to markdown and the client hasn't
  // shown an explicit preference for HTML (e.g. curl's default `*/*`).
  if (defaultsToMarkdown(request) && htmlPreference <= markdownPreference) {
    return "default";
  }
  return null;
}

function getMarkdownCommentPathname(markdownPathname: string, request: NextRequest): string | null {
  const commentId = request.nextUrl.searchParams.get("commentId");
  const postId = markdownPathname.match(/^\/api\/(?:sequence\/[^/]+\/)?post\/([^/]+)$/)?.[1];
  return commentId && postId ? `/api/post/${postId}/comments/${encodeURIComponent(commentId)}` : null;
}

function getMarkdownRewriteResponse(request: NextRequest, addedClientId: string | null): NextResponse | null {
  const markdownPathname = getMarkdownPathname(request.nextUrl.pathname);
  if (!markdownPathname) {
    return null;
  }

  const rewrittenUrl = new URL(getMarkdownCommentPathname(markdownPathname, request) ?? markdownPathname, request.url);
  rewrittenUrl.search = request.nextUrl.search;
  const response = NextResponse.rewrite(rewrittenUrl);
  addVaryHeader(response, "accept");
  if (isClaudeUser(request)) {
    addVaryHeader(response, "user-agent");
  }
  if (addedClientId) {
    return addClientIdToResponseHeaders(response, addedClientId);
  }
  return response;
}

function getMarkdownUnavailableRewriteResponse(request: NextRequest, addedClientId: string | null): NextResponse {
  const unavailableUrl = new URL("/api/markdown-unavailable", request.url);
  const rewriteHeaders = new Headers(request.headers);
  rewriteHeaders.set("x-markdown-unavailable-from", request.nextUrl.pathname);
  const response = NextResponse.rewrite(unavailableUrl, {
    request: { headers: rewriteHeaders },
  });
  addVaryHeader(response, "accept");
  if (addedClientId) {
    return addClientIdToResponseHeaders(response, addedClientId);
  }
  return response;
}

/**
 * For a browser opening the address of a Markdown page, unless it asked for
 * Markdown. The route this rewrites to redirects to the normal page; it's a
 * route because finding that page can take a database lookup.
 */
function getNormalPageRewriteResponse(request: NextRequest): NextResponse | null {
  const { pathname, search } = request.nextUrl;
  if (!matchMarkdownPathname(pathname) || getMarkdownNegotiationMode(request)) {
    return null;
  }
  return NextResponse.rewrite(new URL(`${pathname.replace("/api/", "/api/normalPage/")}${search}`, request.url));
}

function addVaryHeader(response: NextResponse, headerName: string) {
  const existingVary = response.headers.get("vary");
  if (!existingVary) {
    response.headers.set("vary", headerName);
    return;
  }
  const existingParts = existingVary
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  if (!existingParts.includes(headerName.toLowerCase())) {
    response.headers.set("vary", `${existingVary}, ${headerName}`);
  }
}

// Routes eligible logged-out post page requests to the cached post route
// handler (app/cache/posts), whose responses Vercel's CDN caches, one entry
// per post.
function getCachedPostRewriteResponse(request: NextRequest, addedClientId: string | null): NextResponse | null {
  const parsedPath = getCacheablePostPagePath(request);
  if (!parsedPath) {
    return null;
  }
  const targetUrl = new URL(buildCachedPostPath(parsedPath.postId, parsedPath.slug), request.url);
  const response = NextResponse.rewrite(targetUrl);
  response.headers.set('x-lw-post-cache-routing', 'cached');
  if (addedClientId) {
    addClientIdToResponseHeaders(response, addedClientId);
  }
  return response;
}

function shouldProxyForStatusCode(req: NextRequest) {
  if (req.nextUrl.pathname === '/') {
    return false;
  }
  
  return true;
}

function addClientIdToRequestHeaders(headers: Headers, clientId: string): Headers {
  const cookies = headers.get("Cookie")?.split("; ") ?? [];
  const cookiesByName: Record<string, string> = {};
  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");
    if (separatorIndex <= 0) continue;
    cookiesByName[cookie.slice(0, separatorIndex)] = cookie.slice(separatorIndex + 1);
  }
  cookiesByName[CLIENT_ID_COOKIE] = clientId;
  cookiesByName[CLIENT_ID_NEW_COOKIE] = "true";
  const newCookies = Object.entries(cookiesByName).map(([k,v]) => `${k}=${v}`).join("; ");
  const newHeaders = new Headers(headers);
  newHeaders.set("Cookie", newCookies);
  return newHeaders;
}

function addClientIdToRequest(request: NextRequest, clientId: string) {
  request.cookies.set({ name: CLIENT_ID_COOKIE, value: clientId });
  request.cookies.set({ name: CLIENT_ID_NEW_COOKIE, value: "true" });
}

function addClientIdToResponseHeaders(nextResponse: NextResponse, clientId: string): NextResponse {
  // Cookie max-age is in seconds, not milliseconds
  const maxAge = 60 * 60 * 24 * 365;

  nextResponse.cookies.set({ name: CLIENT_ID_COOKIE, value: clientId, path: "/", maxAge });
  nextResponse.cookies.set({ name: CLIENT_ID_NEW_COOKIE, value: "true", path: "/", maxAge });

  return nextResponse;
}

// RSC requests (client-side navigations and prefetches) are excluded because
// none of the middleware's handling applies to them, and because Next strips
// their `_rsc` param and flight headers before running the middleware, which
// makes them indistinguishable from page loads; the status-code proxying and
// the cached post route would respond to them with HTML.
export const config: MiddlewareConfig = {
  matcher: [
    {
      source: "/",
      missing: [
        { type: 'header', key: 'next-router-state-tree' },
        { type: 'header', key: 'rsc' },
      ],
    },
    /*
     * Match all request paths except for the ones starting with:
     * - api (a subset of API routes)
     * - auth (auth routes)
     * - graphql, analyticsEvent, ckeditor-token, feed.xml, podcast (high-volume API routes;
     *   podcast is the podcast feeds, and also their cover art in podcast-cover-art/)
     * - public, reactionImages, excalidraw-assets/, icons/, lexical/,
     *   profile-placeholder- (static files, which would otherwise be fetched twice by the loopback)
     * The rest of these were copied from their docs:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - llms.txt, llms-full.txt, SKILL.md (agent documentation, which would
     *   otherwise get a 406 when requested with Accept: text/markdown)
     */
    {
      source: "/((?!api|$|auth|graphql|graphql2|hocuspocusWebhook|analyticsEvent|public|ckeditor-token|ckeditor-webhook|feed.xml|podcast|reactionImages|excalidraw-assets/|icons/|lexical/|profile-placeholder-|cache/posts|_next/static|_next/image|favicon.ico|sitemap.xml|.well-known|oauth|logout|admin/debugHeaders|robots.txt|llms.txt|llms-full.txt|SKILL.md).*)",
      missing: [
        { type: 'header', key: 'next-router-state-tree' },
        { type: 'header', key: 'rsc' },
      ],
    },
    // Browsers opening an API address as a page (see getNormalPageRewriteResponse).
    // Next doesn't run the middleware again on addresses it rewrites to, so this
    // doesn't include normal pages that are being served as Markdown.
    {
      source: "/api/:path+",
      has: [{ type: 'header', key: 'sec-fetch-dest', value: 'document' }],
    },
    // Every path on the legacy wiki's domain, including the ones excluded
    // above, so that none of this site is served there (see
    // getLegacyWikiRedirectUrl). The hostname is LEGACY_WIKI_HOSTNAME, written
    // out because Next reads the matcher without evaluating the file.
    {
      source: "/:path*",
      has: [{ type: 'host', value: 'wiki.lesswrong.com' }],
    },
  ]
}
