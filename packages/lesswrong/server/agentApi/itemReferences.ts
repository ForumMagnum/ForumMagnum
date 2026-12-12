import type { ForumTypeString } from "@/lib/instanceSettings";
import { asyncFilter } from "@/lib/utils/asyncUtils";
import { matchPath } from "@/lib/vendor/react-router/matchPath";
import { getCollectionAccessFilter, postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { findPostByIdOrSlug } from "@/server/markdownApi/apiUtil";
import { getPublicMarkdownPath } from "@/server/languageModels/publicMarkdown";

export type ItemReference =
  | { kind: "post", idOrSlug: string, sequenceId: string | null }
  | { kind: "comment", commentId: string }
  | { kind: "postOrComment", idOrSlug: string }
  | { kind: "user", slug: string }
  | { kind: "tag", slug: string }
  | { kind: "invalid", reason: string };

interface MarkdownPathPattern {
  path: string
  toReference: (params: Record<string, string>) => ItemReference
}

/**
 * Page URLs are first turned into markdown API paths by the site's own mapping
 * (`routeMarkdownMapping`), so this only needs to know the markdown API's paths.
 */
const markdownPathPatterns: MarkdownPathPattern[] = [
  { path: "/api/post/:idOrSlug/comments/:commentId", toReference: ({ commentId }) => ({ kind: "comment", commentId }) },
  { path: "/api/post/:idOrSlug/comments", toReference: ({ idOrSlug }) => ({ kind: "post", idOrSlug, sequenceId: null }) },
  { path: "/api/post/:idOrSlug", toReference: ({ idOrSlug }) => ({ kind: "post", idOrSlug, sequenceId: null }) },
  { path: "/api/events/:postId/:slug?", toReference: ({ postId }) => ({ kind: "post", idOrSlug: postId, sequenceId: null }) },
  { path: "/api/sequence/:sequenceId/post/:postId", toReference: ({ sequenceId, postId }) => ({ kind: "post", idOrSlug: postId, sequenceId }) },
  { path: "/api/user/:slug", toReference: ({ slug }) => ({ kind: "user", slug }) },
  { path: "/api/tag/:slug", toReference: ({ slug }) => ({ kind: "tag", slug }) },
];

function looksLikeUrl(input: string): boolean {
  return input.includes("/");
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
  const markdownPath = getPublicMarkdownPath(input, forumType);
  if (!markdownPath) {
    return { kind: "invalid", reason: "Not a LessWrong or Alignment Forum page that can be read here." };
  }
  const [pathname] = markdownPath.split("?");
  for (const { path, toReference } of markdownPathPatterns) {
    const match = matchPath<Record<string, string>>(pathname, { path, exact: true, strict: false });
    if (match) {
      return toReference(match.params);
    }
  }
  return { kind: "invalid", reason: "This URL is not a post, comment, user or tag page." };
}

/**
 * Whether the reader in `context` may read this post. A logged-out reader (MCP
 * and the on-site model always read logged out) gets the stricter check that
 * content a model writes about must pass; a signed-in reader of the markdown
 * pages gets what the site shows them.
 */
async function postIsReadable(post: DbPost, context: ResolverContext): Promise<boolean> {
  if (context.forumType === "AlignmentForum" && !post.af) {
    return false;
  }
  const { currentUser } = context;
  return currentUser
    ? await getCollectionAccessFilter("Posts")(currentUser, post, context)
    : await postIsPubliclyVisible(post, context);
}

/** The posts among `posts` that the reader in `context` may read. */
export async function filterReadablePosts<Post extends { _id: string }>(posts: Post[], context: ResolverContext): Promise<Post[]> {
  return await asyncFilter(posts, async ({ _id }) => {
    const post = await context.loaders.Posts.load(_id);
    return !!post && await postIsReadable(post, context);
  });
}

interface CommentVisibilityFields {
  deleted: boolean
  retracted: boolean
}

/**
 * The tools leave out deleted and retracted comments, on top of what the
 * site's comment views hide from the reader.
 */
export function commentIsShown(comment: CommentVisibilityFields): boolean {
  return !comment.deleted && !comment.retracted;
}

/**
 * Whether the reader in `context` may read this comment. `comment` has come
 * from one of the site's comment views, which decide what of a post's
 * comments this reader sees; this adds the tools' own exclusions and the
 * check on the comment's post.
 */
export async function commentIsReadable(comment: CommentVisibilityFields & { postId: string | null }, context: ResolverContext): Promise<boolean> {
  if (!commentIsShown(comment) || !comment.postId) {
    return false;
  }
  const post = await context.loaders.Posts.load(comment.postId);
  return !!post && await postIsReadable(post, context);
}

export type ResolvedReference =
  | { kind: "post", postId: string, sequenceId: string | null }
  | { kind: "comment", commentId: string }
  | { kind: "unavailable", reason: string };

export const notFoundReason = "Not found, or not visible to you.";

async function resolvePost(idOrSlug: string, sequenceId: string | null, context: ResolverContext): Promise<ResolvedReference | null> {
  const post = await findPostByIdOrSlug(idOrSlug, context);
  return post && await postIsReadable(post, context) ? { kind: "post", postId: post._id, sequenceId } : null;
}

/**
 * Works out whether a reference names a post or a comment. Posts are checked
 * for visibility here; comments are checked when they are loaded, through the
 * site's comment view.
 */
export async function resolvePostOrComment(reference: ItemReference, context: ResolverContext): Promise<ResolvedReference> {
  switch (reference.kind) {
    case "post":
      return await resolvePost(reference.idOrSlug, reference.sequenceId, context) ?? { kind: "unavailable", reason: notFoundReason };
    case "comment":
      return { kind: "comment", commentId: reference.commentId };
    case "postOrComment":
      return await resolvePost(reference.idOrSlug, null, context) ?? { kind: "comment", commentId: reference.idOrSlug };
    case "user":
    case "tag":
      return { kind: "unavailable", reason: `This is a ${reference.kind} page; use get_${reference.kind}.` };
    case "invalid":
      return { kind: "unavailable", reason: reference.reason };
  }
}
