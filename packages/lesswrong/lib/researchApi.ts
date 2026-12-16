import { z } from "zod";

export const agentNameSchema = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,63}$/);
export const researchBatchSchema = z.array(z.unknown()).min(1).max(50);

const reference = z.string().trim().min(1).max(2048);
const sharedFields = ["ref", "url", "title", "revision"] as const;
const metadataFields = [
  ...sharedFields, "byline", "postedAt", "karma", "wordCount",
  "postRef", "tagRef", "parentRef", "threadRef", "authorRefs", "af",
] as const;
const directoryFields = new Set<string>([...sharedFields, "name", "slug"]);

export function validDocumentFields(fields: string[] | undefined, directory: boolean) {
  return fields?.every(field => field === "body" ||
    (directory ? directoryFields.has(field) : field !== "name" && field !== "slug")) ?? true;
}

const common = {
  key: z.string().max(128).optional(),
  cursor: z.string().min(1).max(2048).optional(),
};
const pageSize = z.int().min(1).max(50);
const limit = pageSize.default(10);

export const fetchItemSchema = z.strictObject({
  ...common,
  ref: reference.optional(),
  type: z.enum(["post", "user", "tag", "sequence"]).optional(),
  name: reference.optional(),
  slug: reference.optional(),
  include: z.array(z.enum(["recentPosts", "recentComments"])).min(1).max(2).optional(),
  fields: z.array(z.enum([...metadataFields, "name", "slug", "body"])).min(1).max(20).optional(),
}).refine(item => item.ref
  ? !item.type && !item.name && !item.slug
  : item.type && (!!item.name !== !!item.slug), "Provide ref, or type with exactly one of name and slug")
  .refine(item => item.type !== "sequence" || !item.slug, "Use a sequence title or reference");

function hasWriting(types: string[]) {
  return types.includes("posts") || types.includes("comments");
}

export function searchMode(item: SearchItem) {
  if (item.mode) return item.mode;
  if (item.seedRef) return "semantic";
  return item.query && hasWriting(item.types) ? "hybrid" : "keyword";
}

const date = z.union([z.iso.date(), z.iso.datetime({offset: true})]).transform(value => Date.parse(value));
const searchFields = z.strictObject({
  ...common,
  query: z.string().trim().min(1).max(2000).optional(),
  seedRef: reference.optional(),
  mode: z.enum(["keyword", "semantic", "hybrid"]).optional(),
  types: z.array(z.enum(["posts", "comments", "users", "tags", "sequences"])).min(1).max(3).default(["posts", "comments"]),
  authors: z.array(reference).min(1).max(50).optional(),
  tags: z.array(reference).min(1).max(50).optional(),
  tagMatch: z.enum(["any", "all"]).optional(),
  publishedAfter: date.optional(),
  publishedBefore: date.optional(),
  karmaAbove: z.number().optional(),
  af: z.literal(true).optional(),
  sort: z.enum(["relevance", "newest", "oldest", "karma"]).optional(),
  fields: z.array(z.enum([...metadataFields, "name", "slug", "match"])).min(1).max(20).optional(),
  topK: z.int().min(1).max(2000).optional(),
  result: z.enum(["hits", "counts"]).optional(),
  groupBy: z.enum(["year", "month", "author", "tag"]).optional(),
  limit: pageSize.optional(),
});

export const searchItemSchema = searchFields
  .refine(item => !item.tagMatch || item.tags, "tagMatch requires tags")
  .refine(item => item.publishedAfter === undefined || item.publishedBefore === undefined ||
    item.publishedAfter < item.publishedBefore, "Invalid date range")
  .refine(item => !item.seedRef || (!item.query && (!item.mode || item.mode === "semantic")),
    "Use seedRef instead of query, in semantic mode only")
  .refine(item => item.query || item.seedRef || ((!item.mode || item.mode === "keyword") && item.sort !== "relevance"),
    "Similarity and relevance require a query or seedRef")
  .refine(item => item.types.every(type => type === "posts" || type === "comments") ||
    (!hasWriting(item.types) &&
      item.query && (!item.mode || item.mode === "keyword") && (!item.sort || item.sort === "relevance") &&
      !item.authors && !item.tags && !item.af && item.publishedAfter === undefined &&
      item.publishedBefore === undefined && item.karmaAbove === undefined && !item.topK),
    "Search users, tags and sequences separately by keyword, without writing filters")
  .refine(item => validDocumentFields(item.fields, !hasWriting(item.types)),
    "Choose fields supported by the requested types")
  .refine(item => !item.groupBy || (item.result === "counts" && item.types.every(type => type === "posts" || type === "comments")),
    "groupBy requires counts of posts or comments")
  .refine(item => item.result !== "counts" || (!item.fields && !item.sort && !item.topK &&
    searchMode(item) === "keyword"),
    "Counts require a listing or keyword search without fields, sorting or topK")
  .refine(item => !item.topK || searchMode(item) !== "keyword", "topK requires a ranked search");

const commentSort = z.enum(["top", "new", "old"]);
export const commentsItemSchema = z.strictObject({
  ...common,
  ref: reference,
  direction: z.enum(["replies", "ancestors"]).default("replies"),
  depth: z.int().positive().optional(),
  order: z.enum(["depth_first", ...commentSort.options]).optional(),
  siblingOrder: commentSort.optional(),
  fields: z.array(z.enum([...metadataFields, "body", "excerpt", "replyCount"])).min(1).max(20).optional(),
  limit,
}).refine(item => !item.siblingOrder || !item.order || item.order === "depth_first",
  "siblingOrder requires depth_first ordering")
  .refine(item => item.direction !== "ancestors" || (!item.order && !item.siblingOrder),
    "Ancestors are returned nearest first");

export const linksItemSchema = z.strictObject({
  ...common,
  ref: reference,
  direction: z.enum(["inbound", "outbound"]).default("outbound"),
  limit,
});

export type CommentsItem = z.infer<typeof commentsItemSchema>;
export type LinksItem = z.infer<typeof linksItemSchema>;
export type FetchItem = z.infer<typeof fetchItemSchema>;
export type SearchItem = z.infer<typeof searchFields>;
