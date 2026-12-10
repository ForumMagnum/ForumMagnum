import type { ForumTypeString } from "@/lib/instanceSettings";
import { classifyHost } from "@/lib/classifyLink";
import { matchPath } from "@/lib/vendor/react-router/matchPath";
import { getSiteUrl } from "@/lib/vulcan-lib/utils";
import { commentIsPubliclyVisible, postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { findPostByIdOrSlug } from "@/server/markdownApi/apiUtil";

export type ItemReference =
  | { kind: "post", idOrSlug: string }
  | { kind: "comment", commentId: string }
  | { kind: "postOrComment", idOrSlug: string }
  | { kind: "user", slug: string }
  | { kind: "tag", slug: string }
  | { kind: "invalid", reason: string };

interface RoutePattern {
  path: string
  toReference: (params: Record<string, string>, url: URL) => ItemReference
}

function postOrLinkedComment(postId: string, url: URL): ItemReference {
  const commentId = url.searchParams.get("commentId");
  return commentId ? { kind: "comment", commentId } : { kind: "post", idOrSlug: postId };
}

const routePatterns: RoutePattern[] = [
  { path: "/posts/:postId/:slug/comment/:commentId", toReference: ({ commentId }) => ({ kind: "comment", commentId }) },
  { path: "/posts/:postId/:slug/answer/:commentId", toReference: ({ commentId }) => ({ kind: "comment", commentId }) },
  { path: "/posts/slug/:slug", toReference: ({ slug }) => ({ kind: "post", idOrSlug: slug }) },
  { path: "/posts/:postId/:slug?", toReference: ({ postId }, url) => postOrLinkedComment(postId, url) },
  { path: "/s/:sequenceId/p/:postId", toReference: ({ postId }, url) => postOrLinkedComment(postId, url) },
  { path: "/events/:postId/:slug?", toReference: ({ postId }, url) => postOrLinkedComment(postId, url) },
  { path: "/g/:groupId/p/:postId", toReference: ({ postId }, url) => postOrLinkedComment(postId, url) },
  { path: "/api/post/:idOrSlug/comments/:commentId", toReference: ({ commentId }) => ({ kind: "comment", commentId }) },
  { path: "/api/post/:idOrSlug", toReference: ({ idOrSlug }) => ({ kind: "post", idOrSlug }) },
  { path: "/users/:slug", toReference: ({ slug }) => ({ kind: "user", slug }) },
  { path: "/api/user/:slug", toReference: ({ slug }) => ({ kind: "user", slug }) },
  { path: "/w/:slug", toReference: ({ slug }) => ({ kind: "tag", slug }) },
  { path: "/tag/:slug", toReference: ({ slug }) => ({ kind: "tag", slug }) },
  { path: "/api/tag/:slug", toReference: ({ slug }) => ({ kind: "tag", slug }) },
];

function looksLikeUrl(input: string): boolean {
  return input.includes("/");
}

function parseUrl(input: string, forumType: ForumTypeString): URL | null {
  const siteUrl = getSiteUrl(forumType);
  const withScheme = /^[a-z]+:\/\//i.test(input) || input.startsWith("/") ? input : `https://${input}`;
  try {
    const url = new URL(withScheme, siteUrl);
    const isOurs = url.host === new URL(siteUrl).host || classifyHost(url.host) !== "offsite";
    return isOurs ? url : null;
  } catch {
    return null;
  }
}

/**
 * Accepts an ID, a slug, or a URL of LessWrong, the Alignment Forum or a
 * mirror (GreaterWrong).
 */
export function parseItemReference(rawInput: string, forumType: ForumTypeString): ItemReference {
  const input = rawInput.trim();
  if (!input) {
    return { kind: "invalid", reason: "Empty reference." };
  }
  if (!looksLikeUrl(input)) {
    return { kind: "postOrComment", idOrSlug: input };
  }
  const url = parseUrl(input, forumType);
  if (!url) {
    return { kind: "invalid", reason: "Not a LessWrong or Alignment Forum URL." };
  }
  for (const { path, toReference } of routePatterns) {
    const match = matchPath<Record<string, string>>(url.pathname, { path, exact: true, strict: false });
    if (match) {
      return toReference(match.params, url);
    }
  }
  return { kind: "invalid", reason: "This URL is not a post, comment, user or tag page." };
}

/** Comments readable through the agent API: public, and not retracted by their author. */
export async function commentIsAgentReadable(comment: DbComment, context: ResolverContext): Promise<boolean> {
  return !comment.retracted && await commentIsPubliclyVisible(comment, context);
}

export type ResolvedItem =
  | { kind: "post", post: DbPost }
  | { kind: "comment", comment: DbComment }
  | { kind: "unavailable", reason: string };

const notFound: ResolvedItem = { kind: "unavailable", reason: "Not found, or not publicly visible." };

async function resolveCommentId(commentId: string, context: ResolverContext): Promise<ResolvedItem> {
  const comment = await context.loaders.Comments.load(commentId);
  return comment && await commentIsAgentReadable(comment, context) ? { kind: "comment", comment } : notFound;
}

async function resolvePostIdOrSlug(idOrSlug: string, context: ResolverContext): Promise<ResolvedItem> {
  const post = await findPostByIdOrSlug(idOrSlug, context);
  return post && await postIsPubliclyVisible(post, context) ? { kind: "post", post } : notFound;
}

/** Resolves a post or comment reference, returning only items a logged-out reader could see. */
export async function resolvePostOrComment(reference: ItemReference, context: ResolverContext): Promise<ResolvedItem> {
  switch (reference.kind) {
    case "post":
      return await resolvePostIdOrSlug(reference.idOrSlug, context);
    case "comment":
      return await resolveCommentId(reference.commentId, context);
    case "postOrComment": {
      const [asPost, asComment] = await Promise.all([
        resolvePostIdOrSlug(reference.idOrSlug, context),
        resolveCommentId(reference.idOrSlug, context),
      ]);
      return asPost.kind === "post" ? asPost : asComment;
    }
    case "user":
    case "tag":
      return { kind: "unavailable", reason: `This is a ${reference.kind} page; use get_${reference.kind}.` };
    case "invalid":
      return { kind: "unavailable", reason: reference.reason };
  }
}
