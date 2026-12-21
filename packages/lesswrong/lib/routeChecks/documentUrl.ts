import { classifyHost } from "@/lib/classifyLink";
import { parsePath, parseRoute } from "@/lib/routeChecks/parseRoute";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import type { ParamMap } from "../../../../.next/types/routes";
import { objectKeys } from "@/lib/utils/typeGuardUtils";

export interface SearchIdentifier {
  collectionName: SearchIndexCollectionName;
  objectID?: string;
  idOrSlug?: string;
  slug?: string;
  commentId?: string;
  commentsList?: true;
}

export const documentIdPattern = /^(?:[A-Za-z0-9]{17}|[0-9a-f]{24})$/;

const routeCollections = {
  "/api/post/[idOrSlug]": "Posts", "/api/post/[idOrSlug]/comments/[commentId]": "Posts",
  "/api/post/[idOrSlug]/comments": "Posts",
  "/api/user/[slug]": "Users", "/api/tag/[slug]": "Tags",
  "/api/sequence/[id]": "Sequences", "/api/sequence/[id]/post/[postId]": "Posts",
  "/api/events/[id]": "Posts", "/api/events/[id]/[slug]": "Posts",
  "/api/hpmor/[slug]": "Posts", "/api/rationality/[slug]": "Posts", "/api/codex/[slug]": "Posts",
  "/posts/slug/[slug]": "Posts", "/posts/[_id]": "Posts", "/posts/[_id]/[slug]": "Posts", "/posts/[_id]/[slug]/comment/[commentId]": "Posts",
  "/events/[_id]": "Posts", "/events/[_id]/[slug]": "Posts", "/g/[groupId]/p/[_id]": "Posts", "/s/[_id]/p/[postId]": "Posts",
  "/highlights/[slug]": "Posts", "/hpmor/[slug]": "Posts", "/codex/[slug]": "Posts", "/rationality/[slug]": "Posts",
  "/s/[_id]": "Sequences", "/sequences/[_id]": "Sequences",
  "/users/[slug]": "Users", "/user/[slug]": "Users", "/u/[slug]": "Users",
  "/w/[slug]": "Tags", "/w/[slug]/discussion": "Tags",
} satisfies Partial<Record<keyof ParamMap, SearchIndexCollectionName>>;

function onsitePath(search: string, siteUrl?: string): string | undefined {
  if (/^\/(?!\/)/.test(search)) return search;
  if (!/^https?:\/\//i.test(search)) return undefined;
  try {
    const url = new URL(search);
    if (url.username || url.password) return undefined;
    if (classifyHost(url.host) === "offsite" && (!siteUrl || new URL(siteUrl).origin !== url.origin)) return undefined;
    return url.pathname + url.search + url.hash;
  } catch {
    return undefined;
  }
}

export function parseDocumentUrl(search: string, purpose: "read" | "search" = "read", siteUrl?: string): SearchIdentifier | undefined {
  const path = onsitePath(search, siteUrl);
  if (!path) return undefined;
  const location = parsePath(path);
  // The legacy /posts/:id/:slug/:commentId redirect otherwise treats the literal "comment" as an ID.
  const commentPage = purpose === "read" && /^\/posts\/[^/]+\/[^/]+\/comment\/?$/.test(location.pathname);
  if (commentPage) location.pathname = location.pathname.replace(/\/comment\/?$/, "");
  const {routePattern, params, query, hash} = parseRoute({
    location,
    onError: () => {},
    routePatterns: objectKeys(routeCollections),
  });
  if (!routePattern) return undefined;
  const collectionName = routeCollections[routePattern];
  const commentsList = commentPage || routePattern === "/api/post/[idOrSlug]/comments";
  if (purpose === "search" && routePattern.startsWith("/api/")) return undefined;
  const hashId = documentIdPattern.test(hash.slice(1)) ? hash.slice(1) : undefined;
  const queryId = typeof query.commentId === "string" && documentIdPattern.test(query.commentId) ? query.commentId : undefined;
  if (purpose === "read") {
    if (query.commentId !== undefined && !queryId) return undefined;
    if (new Set([params.commentId, hashId, queryId].filter(Boolean)).size > 1) return undefined;
  }
  const commentId = queryId ?? hashId ?? params.commentId;
  const objectID = params.postId ?? params._id ?? params.id;
  const discussion = collectionName === "Posts" || (purpose === "read" && collectionName === "Tags");
  if (purpose === "read" && !discussion && queryId) return undefined;
  return {
    collectionName, objectID, idOrSlug: params.idOrSlug, slug: objectID ? undefined : params.slug,
    commentId: discussion ? commentId : undefined,
    ...(commentsList && !commentId ? {commentsList: true} : {}),
  };
}
