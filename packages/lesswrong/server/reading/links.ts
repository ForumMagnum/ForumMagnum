import { z } from "zod";
import type { LinksItem } from "@/lib/researchApi";
import { getSiteUrl } from "@/lib/vulcan-lib/utils";
import { parseDocumentUrl, type SearchIdentifier } from "@/lib/routeChecks/documentUrl";
import { executePromiseQueue } from "@/lib/utils/asyncUtils";
import { jsonArrayContainsSelector } from "@/lib/utils/viewConstants";
import { onsiteLinks } from "@/server/pingbacks";
import { fingerprint, makeCursor, readCursor } from "./cursor";
import type { PublicDocument, ReadingContext } from "./documents";
import { documentRevision, resolveDocument, resolveDocumentUrl } from "./references";

const inboundPosition = z.object({type: z.enum(["post", "comment"]), offset: z.int().min(0).max(10000000)});
const scanLimit = 100;
const targetLimit = 500;

interface LinkTarget {
  id: string
  slug: string
  isTag: boolean
  commentId?: string
}

async function targetsOf(source: PublicDocument, context: ReadingContext, target?: LinkTarget) {
  const revision = await documentRevision(source, context);
  if (!revision?.html) return [];
  const urls = new Map<string, SearchIdentifier>();
  for (const path of onsiteLinks(revision.html, context.db.forumType)) {
    const url = parseDocumentUrl(path, "read", getSiteUrl(context.db));
    if (!url || (url.collectionName !== "Posts" && !url.commentId)) continue;
    if (target) {
      if (url.commentId !== target.commentId || (url.collectionName === "Tags") !== target.isTag) continue;
      if (url.objectID && url.objectID !== target.id) continue;
      if (url.slug && url.slug !== target.slug) continue;
      if (url.idOrSlug && url.idOrSlug !== target.id && url.idOrSlug !== target.slug) continue;
    }
    urls.set(JSON.stringify(url), url);
    if (urls.size > targetLimit) return null;
  }
  const results = await executePromiseQueue([...urls.values()].map(url => async () => {
    const linked = await resolveDocumentUrl(url, context);
    return linked && linked.ref !== source.ref ? linked.ref : null;
  }), 5);
  return [...new Set(results.filter(ref => ref !== null))];
}

async function outbound(source: PublicDocument, item: LinksItem, context: ReadingContext) {
  const key = fingerprint(["outbound", source.ref, source.revision, context.db.forumType]);
  const offset = item.cursor ? readCursor(item.cursor, key, z.int().positive()) : 0;
  if (offset === null) return {status: "invalid_cursor"};
  const targets = await targetsOf(source, context);
  if (!targets) return {status: "too_large", message: "Too many distinct link targets. Use fetch to inspect this source"};
  const end = offset + item.limit;
  const links = targets.slice(offset, end).map(targetRef => ({sourceRef: source.ref, targetRef}));
  return {status: "ok", ref: source.ref, links, nextCursor: end < targets.length ? makeCursor(key, end) : undefined};
}

async function inboundCandidates(target: LinkTarget, type: "post" | "comment", offset: number, limit: number, db: ResolverContext) {
  const selector = jsonArrayContainsSelector(target.isTag ? "pingbacks.Tags" : "pingbacks.Posts", target.id);
  const options = {sort: {_id: 1}, skip: offset, limit} as const;
  if (type === "comment") return db.Comments.find(selector, options, {_id: 1}).fetch();
  // A post's self-pingbacks are excluded, even when the link is to a comment on the post.
  const posts = target.commentId && !target.isTag ? {$or: [selector, {_id: target.id}]} : selector;
  return db.Posts.find(posts, options, {_id: 1}).fetch();
}

async function inbound(target: PublicDocument, item: LinksItem, context: ReadingContext) {
  const key = fingerprint(["inbound", target.ref, context.db.forumType]);
  const cursor = item.cursor ? readCursor(item.cursor, key, inboundPosition) : {type: "post", offset: 0} as const;
  if (!cursor) return {status: "invalid_cursor"};
  const [kind, id] = (target.postRef ?? target.tagRef ?? target.ref).split(":");
  const host = kind === "tag" ? await context.db.loaders.Tags.load(id) : await context.db.loaders.Posts.load(id);
  if (!host) return {status: "unavailable"};
  const destination = {
    id, slug: host.slug, isTag: kind === "tag",
    commentId: target.ref.startsWith("comment:") ? target.ref.slice("comment:".length) : undefined,
  };
  let {type, offset} = cursor;
  const links = [];
  let remaining = scanLimit;
  while (remaining > 0) {
    const size = Math.min(remaining, 10);
    const candidates = await inboundCandidates(destination, type, offset, size, context.db);
    const matches = await executePromiseQueue(candidates.map(({_id}) => async () => {
      const source = await resolveDocument(`${type}:${_id}`, context);
      if (!source || source.ref === target.ref) return null;
      const targets = await targetsOf(source, context, destination);
      if (!targets) return "too_large";
      return targets.includes(target.ref) ? {sourceRef: source.ref, targetRef: target.ref} : null;
    }), 3);
    for (const match of matches) {
      if (match === "too_large") return {status: "too_large", message: "Too many candidate links to verify"};
      if (match) {
        if (links.length === item.limit) {
          return {status: "ok", ref: target.ref, links, nextCursor: makeCursor(key, {type, offset})};
        }
        links.push(match);
      }
      offset++;
      remaining--;
    }
    if (candidates.length < size) {
      if (type === "comment") return {status: "ok", ref: target.ref, links};
      type = "comment";
      offset = 0;
    }
  }
  return {status: "ok", ref: target.ref, links, nextCursor: makeCursor(key, {type, offset})};
}

export async function getLinks(item: LinksItem, context: ReadingContext) {
  const document = await resolveDocument(item.ref, context);
  if (!document) return {status: "unavailable"};
  return item.direction === "inbound" ? inbound(document, item, context) : outbound(document, item, context);
}
