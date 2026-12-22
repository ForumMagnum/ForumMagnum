import { classifyHost } from "@/lib/classifyLink";
import { parsePath, parseRoute } from "@/lib/routeChecks/parseRoute";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import type { ParamMap } from "../../../../../.next/types/routes";
import { objectKeys } from "@/lib/utils/typeGuardUtils";
import { parseQuery, QueryToken } from "./parseQuery";

export interface SearchIdentifier {
  collectionName: SearchIndexCollectionName;
  objectID?: string;
  slug?: string;
  commentId?: string;
}

export type SearchReading =
  | {t: "Identifier", search: string, identifier: SearchIdentifier}
  | {t: "Advanced", search: string, tokens: QueryToken[]}
  | {t: "Text", search: string, pastedId?: string};

const documentIdPattern = /^(?:[A-Za-z0-9]{17}|[0-9a-f]{24})$/;

const routeCollections = {
  "/posts/slug/[slug]": "Posts", "/posts/[_id]": "Posts", "/posts/[_id]/[slug]": "Posts", "/posts/[_id]/[slug]/comment/[commentId]": "Posts",
  "/events/[_id]": "Posts", "/events/[_id]/[slug]": "Posts", "/g/[groupId]/p/[_id]": "Posts", "/s/[_id]/p/[postId]": "Posts",
  "/highlights/[slug]": "Posts", "/hpmor/[slug]": "Posts", "/codex/[slug]": "Posts", "/rationality/[slug]": "Posts",
  "/s/[_id]": "Sequences", "/sequences/[_id]": "Sequences",
  "/users/[slug]": "Users", "/user/[slug]": "Users", "/u/[slug]": "Users",
  "/w/[slug]": "Tags", "/w/[slug]/discussion": "Tags",
} satisfies Partial<Record<keyof ParamMap, SearchIndexCollectionName>>;

function onsitePath(search: string): string | undefined {
  if (/^\/(?!\/)/.test(search)) return search;
  if (!/^https?:\/\//i.test(search)) return undefined;
  try {
    const url = new URL(search);
    if (url.username || url.password || classifyHost(url.host) === "offsite") return undefined;
    return url.pathname + url.search + url.hash;
  } catch {
    return undefined;
  }
}

export function parseDocumentUrl(search: string): SearchIdentifier | undefined {
  const path = onsitePath(search);
  if (!path) return undefined;
  const {routePattern, params, query, hash} = parseRoute({
    location: parsePath(path),
    onError: () => {},
    routePatterns: objectKeys(routeCollections),
  });
  if (!routePattern) return undefined;
  const collectionName = routeCollections[routePattern];
  const commentId = [query.commentId, hash.slice(1)].find(id => id && documentIdPattern.test(id)) ?? params.commentId;
  const objectID = params.postId ?? params._id;
  return {collectionName, objectID, slug: objectID ? undefined : params.slug, commentId: collectionName === "Posts" ? commentId : undefined};
}

export function readSearch(rawSearch: string): SearchReading {
  const search = rawSearch.trim();
  const identifier = parseDocumentUrl(search);
  if (identifier) return {t: "Identifier", search, identifier};
  const {isAdvanced, tokens} = parseQuery(search);
  if (isAdvanced) return {t: "Advanced", search, tokens};
  return {t: "Text", search, pastedId: documentIdPattern.test(search) ? search : undefined};
}

export function matchText(reading: SearchReading): string {
  return reading.t === "Advanced"
    ? reading.tokens.filter(token => token.type === "must" || token.type === "should").map(token => token.token).join(" ")
    : reading.search;
}
