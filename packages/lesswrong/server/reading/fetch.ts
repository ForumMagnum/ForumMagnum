import { z } from "zod";
import { validDocumentFields, type FetchItem } from "@/lib/researchApi";
import { accessFilterSingle } from "@/lib/utils/schemaUtils";
import { htmlToMarkdown } from "@/server/editor/conversionUtils";
import { getRevisionMarkdown } from "@/server/editor/revisionMarkdown";
import { fingerprint, makeCursor, readCursor } from "./cursor";
import { directoryRevision, projectEntry, type DirectoryEntry } from "./directory";
import { projectDocument, type PublicDocument, type ReadingContext } from "./documents";
import { searchDocuments } from "./search";
import { documentRevision, namedDocument, resolveReference } from "./references";

const bodyPosition = z.strictObject({revision: z.string(), offset: z.int().positive()});
const pageChars = 45000;

export async function fetchDocument(item: FetchItem, context: ReadingContext) {
  const doc = item.ref ? await resolveReference(item.ref, context) : await namedDocument(item, context);
  if (!doc) return {status: "unavailable"} as const;
  if ("status" in doc) return doc;
  if (!validDocumentFields(item.fields, !("postedAt" in doc))) {
    return {status: "invalid", message: "Choose fields supported by this type"};
  }
  if (item.include && !("name" in doc)) {
    return {status: "invalid", message: "Only users and tags support recent writing"};
  }
  const metadata = "postedAt" in doc ? await projectDocument(doc, item.fields, context) : projectEntry(doc, item.fields);
  const body = !item.fields || item.fields.includes("body");
  if (!body && item.cursor) return {status: "invalid", message: "A continuation requires the body field"};
  const contents = body ? await readBody(doc, context, item.cursor) : {status: "ok"};
  if (contents.status !== "ok") return contents;
  if (!item.include) return {...metadata, ...contents};
  const filter = doc.ref.startsWith("user:") ? {authors: [doc.ref]} : {tags: [doc.ref]};
  const included = await Promise.all([...new Set(item.include)].map(async list => {
    const types = list === "recentPosts" ? "posts" : "comments";
    const page = await searchDocuments({...filter, types: [types], limit: 10}, context);
    return [list, page] as const;
  }));
  return {...metadata, ...contents, ...Object.fromEntries(included)};
}

async function writingMarkdown(doc: PublicDocument, context: ReadingContext) {
  const contents = await documentRevision(doc, context);
  return contents && getRevisionMarkdown(contents, context.db);
}

async function directoryMarkdown(doc: DirectoryEntry, {db}: ReadingContext) {
  const contents = await directoryRevision(doc, db);
  if (!contents) return "";
  if (doc.revision) {
    const revision = await db.loaders.Revisions.load(doc.revision);
    if (!revision || revision.documentId !== contents.documentId || revision.fieldName !== contents.fieldName ||
        revision.collectionName !== contents.collectionName || revision.draft ||
        !await accessFilterSingle(null, "Revisions", revision, db)) return null;
  }
  return await getRevisionMarkdown(contents, db) ?? htmlToMarkdown(contents.html ?? "");
}

export async function readBody(doc: PublicDocument | DirectoryEntry, context: ReadingContext, cursor?: string) {
  const query = fingerprint([doc.ref, context.db.forumType, "markdown"]);
  const position = cursor ? readCursor(cursor, query, bodyPosition) : undefined;
  if (position === null) return {status: "invalid_cursor"} as const;
  const markdown = "postedAt" in doc ? await writingMarkdown(doc, context) : await directoryMarkdown(doc, context);
  if (markdown === null) return {status: "unavailable"} as const;
  const revision = fingerprint([doc.revision, markdown]);
  if (position && position.revision !== revision) return {status: "changed"} as const;
  const offset = position?.offset ?? 0;
  if (offset > markdown.length) return {status: "invalid_cursor"} as const;
  let end = offset + pageChars;
  if (/[\uD800-\uDBFF]/.test(markdown.charAt(end - 1))) end--;
  const nextCursor = end < markdown.length ? makeCursor(query, {revision, offset: end}) : undefined;
  return {status: "ok", body: markdown.slice(offset, end), nextCursor} as const;
}
