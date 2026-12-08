import { classifyHost } from "@/lib/classifyLink";
import { parsePath, parseRoute } from "@/lib/routeChecks/parseRoute";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import type { ParamMap } from "../../../../../.next/types/routes";
import { objectKeys } from "@/lib/utils/typeGuardUtils";
import { contentTokens, parseQuery, QueryToken } from "./parseQuery";

export interface SearchIdentifier {
  collectionName: SearchIndexCollectionName;
  objectID?: string;
  slug?: string;
  commentId?: string;
}

/** How a search is read: a link to a document, advanced syntax, or plain text */
export type SearchReading =
  | {t: "Identifier", search: string, identifier: SearchIdentifier}
  | {t: "Advanced", search: string, tokens: QueryToken[]}
  | {t: "Text", search: string, tokenCount: number, pastedId?: string};

export type TextReading = Extract<SearchReading, {t: "Text"}>;

const documentIdPattern = /^(?:[A-Za-z0-9]{17}|[0-9a-f]{24})$/;

const post = (objectID: string): SearchIdentifier => ({collectionName: "Posts", objectID});
const postBySlug = (slug: string): SearchIdentifier => ({collectionName: "Posts", slug});
const sequence = (objectID: string): SearchIdentifier => ({collectionName: "Sequences", objectID});
const user = (slug: string): SearchIdentifier => ({collectionName: "Users", slug});
const tag = (slug: string): SearchIdentifier => ({collectionName: "Tags", slug});

const routeIdentifiers = {
  '/posts/slug/[slug]': ({slug}) => postBySlug(slug),
  '/posts/[_id]': ({_id}) => post(_id),
  '/posts/[_id]/[slug]': ({_id}) => post(_id),
  '/posts/[_id]/[slug]/comment/[commentId]': ({_id, commentId}) => ({...post(_id), commentId}),
  '/events/[_id]': ({_id}) => post(_id),
  '/events/[_id]/[slug]': ({_id}) => post(_id),
  '/g/[groupId]/p/[_id]': ({_id}) => post(_id),
  '/s/[_id]/p/[postId]': ({postId}) => post(postId),
  '/highlights/[slug]': ({slug}) => postBySlug(slug),
  '/hpmor/[slug]': ({slug}) => postBySlug(slug),
  '/codex/[slug]': ({slug}) => postBySlug(slug),
  '/rationality/[slug]': ({slug}) => postBySlug(slug),
  '/s/[_id]': ({_id}) => sequence(_id),
  '/sequences/[_id]': ({_id}) => sequence(_id),
  '/users/[slug]': ({slug}) => user(slug),
  '/user/[slug]': ({slug}) => user(slug),
  '/u/[slug]': ({slug}) => user(slug),
  '/w/[slug]': ({slug}) => tag(slug),
  '/w/[slug]/discussion': ({slug}) => tag(slug),
} satisfies Partial<Record<keyof ParamMap, (params: Record<string, string>) => SearchIdentifier>>;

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
    routePatterns: objectKeys(routeIdentifiers),
  });
  if (!routePattern) return undefined;
  const identifier: SearchIdentifier = routeIdentifiers[routePattern](params);
  const commentId = [query.commentId, hash.slice(1)].find(id => id && documentIdPattern.test(id));
  return commentId && identifier.collectionName === "Posts" ? {...identifier, commentId} : identifier;
}

export function readSearch(rawSearch: string): SearchReading {
  const search = rawSearch.trim();
  const identifier = parseDocumentUrl(search);
  if (identifier) return {t: "Identifier", search, identifier};
  const {isAdvanced, tokens} = parseQuery(search);
  if (isAdvanced) return {t: "Advanced", search, tokens};
  return {
    t: "Text",
    search,
    tokenCount: contentTokens(search).length,
    pastedId: documentIdPattern.test(search) ? search : undefined,
  };
}

/** The words a reading matches document text against */
export function matchText(reading: SearchReading): string {
  return reading.t === "Advanced"
    ? reading.tokens.filter(token => token.type === "must" || token.type === "should").map(token => token.token).join(" ")
    : reading.search;
}
