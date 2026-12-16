import type { SearchItem } from "@/lib/researchApi";
import type { SearchFilterParams, WritingPopulation } from "@/lib/search/searchFilters";
import { getSiteUrl } from "@/lib/vulcan-lib/utils";
import { parseDocumentUrl } from "@/lib/routeChecks/documentUrl";
import { readDirectoryEntry } from "./directory";
import { publicTag, type PublicDocument, type ReadingContext } from "./documents";

interface Lookup {
  id?: string
  name?: string
  slug?: string
}

function lookupReference(value: string, kind: "user" | "tag", db: ResolverContext): Lookup {
  if (value.startsWith(kind + ":")) return {id: value.slice(kind.length + 1)};
  const parsed = parseDocumentUrl(value, "read", getSiteUrl(db));
  if (parsed && !parsed.commentId && parsed.collectionName === (kind === "user" ? "Users" : "Tags")) {
    return {slug: parsed.slug};
  }
  return {name: value, slug: value, id: value};
}

async function lookupRows(lookups: Lookup[], kind: "user" | "tag", db: ResolverContext) {
  const names = lookups.flatMap(value => value.name ?? []);
  const ids = lookups.flatMap(value => value.id ?? []);
  const slugs = lookups.flatMap(value => value.slug ?? []);
  const alternatives = [
    ...(ids.length ? [{_id: {$in: ids}}] : []),
    ...(slugs.length ? [{slug: {$in: slugs}}, {oldSlugs: {$in: slugs}}] : []),
  ];
  const projection = {_id: 1, oldSlugs: 1} as const;
  if (kind === "user") {
    const display = db.forumType === "AlignmentForum" ? {fullName: {$in: names}} : {username: {$in: names}};
    return db.Users.find({$or: [...alternatives, {displayName: {$in: names}}, display]}, {limit: 101}, projection).fetch();
  }
  return db.Tags.find({$or: [...alternatives, {name: {$in: names}}]}, {limit: 101}, projection).fetch();
}

export async function resolveNames(values: Array<string | Lookup>, kind: "user" | "tag", db: ResolverContext) {
  const lookups = values.map(value => typeof value === "string" ? lookupReference(value, kind, db) : value);
  const rows = await lookupRows(lookups, kind, db);
  if (rows.length > 100) return {status: "invalid", message: "Narrow the list or use IDs"} as const;
  const visible = await Promise.all(rows.map(row => readDirectoryEntry(kind, row._id, db)));
  const result: string[] = [];
  for (const value of lookups) {
    const matches = visible.flatMap((doc, i) => {
      if (!doc) return [];
      const {oldSlugs, _id} = rows[i];
      if (value.id === _id || value.name === doc.title ||
          (value.slug && (value.slug === doc.slug || oldSlugs.includes(value.slug)))) {
        return [{id: _id, ref: doc.ref, name: doc.title, slug: doc.slug}];
      }
      return [];
    });
    if (!matches.length) return {status: "unavailable"} as const;
    if (matches.length > 1) {
      return {status: "ambiguous", candidates: matches.map(({ref, name, slug}) => ({ref, name, slug}))} as const;
    }
    result.push(matches[0].id);
  }
  return {status: "ok", ids: result} as const;
}

export async function resolveFilters(item: SearchItem, {db}: ReadingContext) {
  const filters: SearchFilterParams = {
    publishedAfter: item.publishedAfter, publishedBefore: item.publishedBefore, tagMatch: item.tagMatch,
    af: item.af || db.forumType === "AlignmentForum" ? true : undefined,
  };
  if (item.authors) {
    const authors = await resolveNames(item.authors, "user", db);
    if (authors.status !== "ok") return authors;
    filters.authorIds = authors.ids;
  }
  if (item.tags) {
    const tags = await resolveNames(item.tags, "tag", db);
    if (tags.status !== "ok") return tags;
    filters.tagIds = tags.ids;
  }
  return {status: "ok", filters} as const;
}

async function documentTagIds(doc: PublicDocument, db: ResolverContext) {
  if (doc.tagRef) return [doc.tagRef.slice("tag:".length)];
  const post = await db.loaders.Posts.load((doc.postRef ?? doc.ref).slice("post:".length));
  const relevance = post?.tagRelevance ?? {};
  return Object.keys(relevance).filter(id => relevance[id] >= 1);
}

export async function matchesFilters(doc: PublicDocument, {filters, karmaAbove}: WritingPopulation, db: ResolverContext) {
  if (filters.publishedAfter !== undefined && doc.postedAt.getTime() < filters.publishedAfter) return false;
  if (filters.publishedBefore !== undefined && doc.postedAt.getTime() >= filters.publishedBefore) return false;
  if (filters.af && !doc.af) return false;
  if (karmaAbove !== undefined && (doc.karma === null || doc.karma <= karmaAbove)) return false;
  if (filters.authorIds && !filters.authorIds.some(id => doc.authorRefs.includes(`user:${id}`))) return false;
  const postRef = doc.postRef ?? (doc.ref.startsWith("post:") ? doc.ref : null);
  if (postRef) {
    const post = await db.loaders.Posts.load(postRef.slice("post:".length));
    if (!post || post.deletedDraft || (!doc.postRef && post.shortform)) return false;
  }
  if (!filters.tagIds) return true;
  const tags = await documentTagIds(doc, db);
  const matches = filters.tagIds.map(id => tags.includes(id));
  return filters.tagMatch === "all" ? matches.every(Boolean) : matches.some(Boolean);
}

async function groupValues(doc: PublicDocument, groupBy: NonNullable<SearchItem["groupBy"]>, db: ResolverContext) {
  switch (groupBy) {
    case "year": return [doc.postedAt.toISOString().slice(0, 4)];
    case "month": return [doc.postedAt.toISOString().slice(0, 7)];
    case "author": return [...new Set(doc.authorRefs)];
    case "tag": return (await documentTagIds(doc, db)).map(id => `tag:${id}`);
  }
}

export async function documentCounts(docs: PublicDocument[], groupBy: SearchItem["groupBy"], db: ResolverContext) {
  const count = docs.length;
  if (!groupBy) return {count};
  const groups = new Map<string, number>();
  const values = await Promise.all(docs.map(doc => groupValues(doc, groupBy, db)));
  for (const value of values.flat()) groups.set(value, (groups.get(value) ?? 0) + 1);
  if (groupBy === "tag") {
    await Promise.all([...groups.keys()].map(async value => {
      if (!await publicTag(value.slice("tag:".length), db)) groups.delete(value);
    }));
  }
  return {count, groupBy, groups: [...groups].map(([value, count]) => ({value, count}))};
}
