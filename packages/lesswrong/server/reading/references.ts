import type { FetchItem } from "@/lib/researchApi";
import { getDenormalizedEditableResolver } from "@/lib/editor/make_editable";
import { getSiteUrl } from "@/lib/vulcan-lib/utils";
import { parseDocumentUrl, type SearchIdentifier } from "@/lib/routeChecks/documentUrl";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { readDirectoryEntry } from "./directory";
import { resolveNames } from "./filters";
import { readComment, readPost, type PublicDocument, type ReadingContext } from "./documents";

const commentContents = getDenormalizedEditableResolver("Comments", "contents");

export async function namedDocument(item: FetchItem, context: ReadingContext) {
  const {type, name, slug} = item;
  const {db} = context;
  if (type === "user" || type === "tag") {
    const result = await resolveNames([{name, slug}], type, db);
    if (result.status !== "ok") return result;
    return readDirectoryEntry(type, result.ids[0], db);
  }
  const options = {limit: 101};
  const rows = type === "post"
    ? await db.Posts.find(slug ? {slug} : {title: name}, options, {_id: 1}).fetch()
    : await db.Sequences.find({title: name}, options, {_id: 1}).fetch();
  if (rows.length > 100) return {status: "invalid", message: "Too many matches. Use a typed reference."};
  const docs = await Promise.all(rows.map(({_id}) => type === "post"
    ? readPost(_id, context)
    : readDirectoryEntry("sequence", _id, db)));
  const visible = docs.filter(doc => doc !== null);
  if (visible.length <= 1) return visible[0] ?? null;
  return {status: "ambiguous", candidates: visible.map(doc => ({ref: doc.ref, name: doc.title, url: doc.url}))};
}

export async function resolveReference(ref: string, context: ReadingContext) {
  const typed = /^(post|comment|user|tag|sequence):([a-zA-Z0-9_-]{1,64})$/.exec(ref);
  if (typed) {
    const [, kind, id] = typed;
    if (kind === "post") return readPost(id, context);
    if (kind === "comment") return readComment(id, context);
    if (kind === "user" || kind === "tag" || kind === "sequence") return readDirectoryEntry(kind, id, context.db);
  }
  const url = parseDocumentUrl(ref, "read", getSiteUrl(context.db));
  if (!url) return null;
  if (url.collectionName === "Sequences" && url.objectID) return readDirectoryEntry("sequence", url.objectID, context.db);
  if (!url.commentId && url.slug && (url.collectionName === "Users" || url.collectionName === "Tags")) {
    return namedDocument({type: url.collectionName === "Users" ? "user" : "tag", slug: url.slug}, context);
  }
  return resolveDocumentUrl(url, context);
}

export async function resolveDocument(ref: string, context: ReadingContext): Promise<PublicDocument | null> {
  const result = await resolveReference(ref, context);
  return result && "postedAt" in result ? result : null;
}

export async function resolveDocumentUrl(url: SearchIdentifier, context: ReadingContext): Promise<PublicDocument | null> {
  const {commentId, objectID, slug, collectionName, idOrSlug} = url;
  if (collectionName === "Tags" && slug && commentId) {
    const comment = await readComment(commentId, context);
    if (!comment?.tagRef) return null;
    const tag = await context.db.loaders.Tags.load(comment.tagRef.slice("tag:".length));
    return tag && (tag.slug === slug || tag.oldSlugs.includes(slug)) ? comment : null;
  }
  if (collectionName !== "Posts") return null;
  let postId = objectID;
  if (idOrSlug && await context.db.loaders.Posts.load(idOrSlug)) postId = idOrSlug;
  if (!postId && (idOrSlug || slug)) {
    const doc = await namedDocument({type: "post", slug: idOrSlug ?? slug}, context);
    if (!doc || !("postedAt" in doc)) return null;
    postId = doc.ref.slice("post:".length);
  }
  if (!postId) return null;
  if (!commentId) return readPost(postId, context);
  const comment = await readComment(commentId, context);
  return comment?.postRef === `post:${postId}` ? comment : null;
}

export async function documentRevision(doc: PublicDocument, {db}: ReadingContext) {
  const [kind, id] = doc.ref.split(":");
  if (kind === "comment") {
    const comment = await db.loaders.Comments.load(id);
    if (!comment || comment.contents_latest !== doc.revision ||
        !await accessFilterSingle(null, "Comments", comment, db)) return null;
    return commentContents(comment, {}, db);
  }
  if (!doc.revision) return null;
  const revision = await db.loaders.Revisions.load(doc.revision);
  if (!revision || revision.documentId !== id || revision.collectionName !== "Posts" ||
      revision.fieldName !== "contents" || revision.draft || !await accessFilterSingle(null, "Revisions", revision, db)) return null;
  return revision;
}
