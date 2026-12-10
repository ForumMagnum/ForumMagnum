import { z } from "zod";
import type { FieldValue, SearchHit, SearchTotalHits } from "@elastic/elasticsearch/lib/api/types";
import { postGetAbsolutePageUrl } from "@/lib/collections/posts/helpers";
import { commentGetAbsolutePageUrlFromIds } from "@/lib/collections/comments/helpers";
import { userGetProfileUrlFromSlug } from "@/lib/collections/users/helpers";
import { tagGetUrl } from "@/lib/collections/tags/helpers";
import { sequenceGetPageUrl } from "@/lib/collections/sequences/helpers";
import { makeAbsolute } from "@/lib/vulcan-lib/utils";
import { searchSortValues, type SearchFilterParams, type SearchSort } from "@/lib/search/searchFilters";
import type { SearchIndexCollectionName } from "@/lib/search/searchUtil";
import ElasticService, { extractNamedHighlight, hitIndexName } from "@/server/search/elastic/ElasticService";
import type { ElasticDocument } from "@/server/search/elastic/ElasticClient";
import { collectionNameToConfig, indexToCollectionName } from "@/server/search/elastic/ElasticConfig";
import { postIsPubliclyVisible } from "@/server/permissions/accessFilters";
import { defineAgentApiOperation, formatRetryAfter } from "./operation";
import { commentIsAgentReadable, parseItemReference, resolvePostOrComment } from "./itemReferences";
import { resolveUser } from "./getUserOperation";
import { resolveTag } from "./getTagOperation";
import { ITEM_SEPARATOR, formatDate, joinMetadata } from "./rendering";

const MAX_QUERIES = 50;
const MAX_RESULTS_PER_QUERY = 50;
const MAX_FILTER_REFERENCES = 10;
const SEARCH_TIMEOUT_MS = 15_000;
const SNIPPET_MARK = "**";

const searchTypeValues = ["posts", "comments", "users", "tags", "sequences"] as const;
type SearchType = typeof searchTypeValues[number];

const searchTypeCollections: Record<SearchType, SearchIndexCollectionName> = {
  posts: "Posts",
  comments: "Comments",
  users: "Users",
  tags: "Tags",
  sequences: "Sequences",
};

const dateString = z.string()
  .refine(value => !Number.isNaN(Date.parse(value)), "Expected a date such as 2024-01-31");

const searchQuerySchema = z.object({
  query: z.string().max(1000).default("")
    .describe("Search text. Supports \"quoted phrases\", -exclusions, user:name and tag:name. A pasted LessWrong link finds that document. Leave empty to list everything that matches the filters. Words here are matched against the text, so put dates in published_after and published_before instead."),
  types: z.array(z.enum(searchTypeValues)).min(1).default([...searchTypeValues])
    .describe("Content types to include. Default: all"),
  authors: z.array(z.string()).max(MAX_FILTER_REFERENCES).optional()
    .describe("Only content by any of these users, each as a username, profile URL, user ID or display name. Posts count their coauthors"),
  tags: z.array(z.string()).max(MAX_FILTER_REFERENCES).optional()
    .describe("Only content with these tags, each as a slug, name, ID or tag URL"),
  tag_match: z.enum(["any", "all"]).default("any")
    .describe("With tags: whether content needs any or all of them"),
  post: z.string().optional()
    .describe("Only comments on this post (URL, ID or slug), and the post itself"),
  published_after: dateString.optional(),
  published_before: dateString.optional(),
  min_karma: z.number().int().optional()
    .describe("Only content with at least this karma"),
  alignment_forum: z.boolean().default(false)
    .describe("Only Alignment Forum content"),
  sort: z.enum(searchSortValues).default("relevance")
    .describe("relevance also matches near-spellings of the search words; karma, newest and oldest match only the words as written"),
  limit: z.number().int().min(1).max(MAX_RESULTS_PER_QUERY).default(10)
    .describe("Results per page"),
  cursor: z.string().optional()
    .describe("The cursor from a previous result, to get the next page of the same query"),
});

const inputSchema = z.object({
  queries: z.array(searchQuerySchema).min(1).max(MAX_QUERIES)
    .describe(`Up to ${MAX_QUERIES} searches, run in parallel, each with its own filters`),
});

type SearchInput = z.infer<typeof inputSchema>;
type SearchQueryInput = z.infer<typeof searchQuerySchema>;

const cursorSchema = z.object({
  sort: z.enum(searchSortValues),
  after: z.array(z.union([z.string(), z.number(), z.boolean(), z.null()])),
});

const authorSourceSchema = z.object({ authorDisplayName: z.string().nullish() });
const userSourceSchema = z.object({ displayName: z.string(), slug: z.string(), karma: z.number(), commentCount: z.number() });
const tagSourceSchema = z.object({ name: z.string(), slug: z.string(), postCount: z.number() });
const sequenceSourceSchema = z.object({ title: z.string().nullable(), authorDisplayName: z.string().nullish() });

interface SearchResultView {
  key: string
  id: string
  heading: string
  metadata: string
  snippet: string | null
}

type QueryOutcome =
  | { status: "ok", description: string, total: number, results: SearchResultView[], nextCursor: string | null }
  | { status: "invalid", description: string, reason: string }
  | { status: "rate_limited", description: string, retryAfterSeconds: number };

type Resolution<T> = { ok: true, value: T } | { ok: false, reason: string };

function describeQuery(input: SearchQueryInput): string {
  const text = input.query ? `"${input.query}"` : "(no text)";
  const allTypes = input.types.length === searchTypeValues.length;
  return joinMetadata([
    text,
    !allTypes && `types: ${input.types.join(", ")}`,
    !!input.authors?.length && `authors: ${input.authors.join(", ")}`,
    !!input.tags?.length && `tags (${input.tag_match}): ${input.tags.join(", ")}`,
    input.post && `post: ${input.post}`,
    input.published_after && `after ${input.published_after}`,
    input.published_before && `before ${input.published_before}`,
    input.min_karma !== undefined && `karma ≥ ${input.min_karma}`,
    input.alignment_forum && "Alignment Forum",
    `sort: ${input.sort}`,
  ]);
}

async function resolveAuthorIds(authors: string[], context: ResolverContext): Promise<Resolution<string[]>> {
  const resolved = await Promise.all(authors.map(async author => ({ author, user: (await resolveUser(author, context)).user })));
  const unknown = resolved.find(({ user }) => !user);
  if (unknown) {
    return { ok: false, reason: `No user found for author "${unknown.author}".` };
  }
  return { ok: true, value: resolved.flatMap(({ user }) => user ? [user._id] : []) };
}

async function resolveTagIds(tags: string[], context: ResolverContext): Promise<Resolution<string[]>> {
  const resolved = await Promise.all(tags.map(async tagInput => ({ tagInput, tag: await resolveTag(tagInput, context) })));
  const unknown = resolved.find(({ tag }) => !tag);
  if (unknown) {
    return { ok: false, reason: `No tag found for "${unknown.tagInput}".` };
  }
  return { ok: true, value: resolved.flatMap(({ tag }) => tag ? [tag._id] : []) };
}

async function resolvePostId(postInput: string | undefined, context: ResolverContext): Promise<Resolution<string | undefined>> {
  if (postInput === undefined) {
    return { ok: true, value: undefined };
  }
  const resolved = await resolvePostOrComment(parseItemReference(postInput, context.forumType), context);
  if (resolved.kind !== "post") {
    return { ok: false, reason: `"${postInput}" is not a publicly visible post.` };
  }
  return { ok: true, value: resolved.post._id };
}

async function resolveFilters(input: SearchQueryInput, context: ResolverContext): Promise<Resolution<SearchFilterParams>> {
  const [authorIds, tagIds, postId] = await Promise.all([
    resolveAuthorIds(input.authors ?? [], context),
    resolveTagIds(input.tags ?? [], context),
    resolvePostId(input.post, context),
  ]);
  if (!authorIds.ok) return authorIds;
  if (!tagIds.ok) return tagIds;
  if (!postId.ok) return postId;
  return {
    ok: true,
    value: {
      authorIds: authorIds.value.length ? authorIds.value : undefined,
      tagIds: tagIds.value.length ? tagIds.value : undefined,
      tagMatch: tagIds.value.length ? input.tag_match : undefined,
      postId: postId.value,
      publishedAfter: input.published_after === undefined ? undefined : Date.parse(input.published_after),
      publishedBefore: input.published_before === undefined ? undefined : Date.parse(input.published_before),
      minKarma: input.min_karma,
      af: input.alignment_forum ? true : undefined,
    },
  };
}

function encodeCursor(sort: SearchSort, after: FieldValue[]): string {
  return Buffer.from(JSON.stringify({ sort, after })).toString("base64url");
}

function parseCursorJson(cursor: string): unknown {
  try {
    return JSON.parse(Buffer.from(cursor, "base64url").toString());
  } catch {
    return null;
  }
}

function decodeCursor(cursor: string | undefined, sort: SearchSort): Resolution<FieldValue[] | undefined> {
  if (cursor === undefined) {
    return { ok: true, value: undefined };
  }
  const parsed = cursorSchema.safeParse(parseCursorJson(cursor));
  if (!parsed.success) {
    return { ok: false, reason: "The cursor is not one this tool returned." };
  }
  if (parsed.data.sort !== sort) {
    return { ok: false, reason: `The cursor came from a search sorted by ${parsed.data.sort}, not ${sort}.` };
  }
  return { ok: true, value: parsed.data.after };
}

function totalHits(total: number | SearchTotalHits | undefined): number {
  return typeof total === "number" ? total : total?.value ?? 0;
}

function snippetOf(hit: SearchHit<ElasticDocument>, collectionName: SearchIndexCollectionName): string | null {
  const snippet = extractNamedHighlight(hit.highlight, collectionNameToConfig(collectionName).snippet).value;
  return snippet ? snippet.replace(/\s+/g, " ").trim() : null;
}

async function viewPost(id: string, source: ElasticDocument, snippet: string | null, context: ResolverContext): Promise<SearchResultView | null> {
  const post = await context.loaders.Posts.load(id);
  if (!post || !await postIsPubliclyVisible(post, context)) {
    return null;
  }
  const { authorDisplayName } = authorSourceSchema.parse(source);
  return {
    key: `Posts:${id}`,
    id,
    heading: `Post: [${post.title}](${postGetAbsolutePageUrl(post, context.forumType)})`,
    metadata: joinMetadata([
      authorDisplayName && `by ${authorDisplayName}`,
      formatDate(post.postedAt),
      `${post.baseScore} karma`,
      `${post.commentCount} comments`,
      post.af && "Alignment Forum",
      `id ${id}`,
    ]),
    snippet,
  };
}

async function viewComment(id: string, source: ElasticDocument, snippet: string | null, context: ResolverContext): Promise<SearchResultView | null> {
  const comment = await context.loaders.Comments.load(id);
  if (!comment?.postId || !await commentIsAgentReadable(comment, context)) {
    return null;
  }
  const post = await context.loaders.Posts.load(comment.postId);
  if (!post) {
    throw new Error(`Comment ${id} is readable but its post ${comment.postId} did not load`);
  }
  const { authorDisplayName } = authorSourceSchema.parse(source);
  const url = commentGetAbsolutePageUrlFromIds({ postId: post._id, postSlug: post.slug, commentId: id }, context.forumType);
  return {
    key: `Comments:${id}`,
    id,
    heading: `Comment by ${authorDisplayName ?? "[anonymous]"} on [${post.title}](${url})`,
    metadata: joinMetadata([
      formatDate(comment.postedAt),
      `${comment.baseScore} karma`,
      comment.parentCommentId ? `reply to comment ${comment.parentCommentId}` : "top-level comment",
      `id ${id}`,
      `post ${post._id}`,
    ]),
    snippet,
  };
}

function viewUser(id: string, source: ElasticDocument, snippet: string | null, context: ResolverContext): SearchResultView {
  const user = userSourceSchema.parse(source);
  return {
    key: `Users:${id}`,
    id,
    heading: `User: [${user.displayName}](${makeAbsolute(userGetProfileUrlFromSlug(user.slug), context.forumType)})`,
    metadata: joinMetadata([`${user.karma} karma`, `${user.commentCount} comments`, `slug ${user.slug}`, `id ${id}`]),
    snippet,
  };
}

function viewTag(id: string, source: ElasticDocument, snippet: string | null, context: ResolverContext): SearchResultView {
  const tag = tagSourceSchema.parse(source);
  return {
    key: `Tags:${id}`,
    id,
    heading: `Tag: [${tag.name}](${makeAbsolute(tagGetUrl(tag), context.forumType)})`,
    metadata: joinMetadata([`${tag.postCount} posts`, `slug ${tag.slug}`, `id ${id}`]),
    snippet,
  };
}

function viewSequence(id: string, source: ElasticDocument, snippet: string | null, context: ResolverContext): SearchResultView {
  const sequence = sequenceSourceSchema.parse(source);
  return {
    key: `Sequences:${id}`,
    id,
    heading: `Sequence: [${sequence.title ?? "Untitled"}](${makeAbsolute(sequenceGetPageUrl({ _id: id }), context.forumType)})`,
    metadata: joinMetadata([sequence.authorDisplayName && `by ${sequence.authorDisplayName}`, `id ${id}`]),
    snippet,
  };
}

async function viewHit(hit: SearchHit<ElasticDocument>, context: ResolverContext): Promise<SearchResultView | null> {
  const collectionName = indexToCollectionName(hitIndexName(hit));
  const source = hit._source;
  if (!source) {
    throw new Error(`Search hit ${hit._index}/${hit._id} has no source`);
  }
  const snippet = snippetOf(hit, collectionName);
  switch (collectionName) {
    case "Posts": return await viewPost(hit._id, source, snippet, context);
    case "Comments": return await viewComment(hit._id, source, snippet, context);
    case "Users": return viewUser(hit._id, source, snippet, context);
    case "Tags": return viewTag(hit._id, source, snippet, context);
    case "Sequences": return viewSequence(hit._id, source, snippet, context);
  }
}

async function runSearchQuery(input: SearchQueryInput, context: ResolverContext): Promise<QueryOutcome> {
  const description = describeQuery(input);
  const searchAfter = decodeCursor(input.cursor, input.sort);
  const filters = await resolveFilters(input, context);
  if (!filters.ok) return { status: "invalid", description, reason: filters.reason };
  if (!searchAfter.ok) return { status: "invalid", description, reason: searchAfter.reason };

  const response = await new ElasticService().searchUnified({
    collectionNames: input.types.map(type => searchTypeCollections[type]),
    query: input.query,
    filters: filters.value,
    audience: "agent",
    sort: input.sort,
    offset: 0,
    limit: input.limit + 1,
    searchAfter: searchAfter.value,
    preTag: SNIPPET_MARK,
    postTag: SNIPPET_MARK,
  }, SEARCH_TIMEOUT_MS);
  const hits = response.hits.hits.slice(0, input.limit);
  const views = await Promise.all(hits.map(hit => viewHit(hit, context)));
  const lastSort = hits.at(-1)?.sort;
  const hasMore = response.hits.hits.length > input.limit;
  return {
    status: "ok",
    description,
    total: totalHits(response.hits.total),
    results: views.flatMap(view => view ? [view] : []),
    nextCursor: hasMore && lastSort ? encodeCursor(input.sort, lastSort) : null,
  };
}

function rateLimitedOutcomes(refused: SearchQueryInput[], retryAfterSeconds: number | null): QueryOutcome[] {
  if (refused.length === 0) {
    return [];
  }
  if (retryAfterSeconds === null) {
    throw new Error("Queries were refused by the rate limit without a retry time");
  }
  return refused.map(query => ({ status: "rate_limited", description: describeQuery(query), retryAfterSeconds }));
}

async function search(input: SearchInput, context: ResolverContext, allowedItems: number, retryAfterSeconds: number | null): Promise<QueryOutcome[]> {
  const outcomes = await Promise.all(input.queries.slice(0, allowedItems).map(query => runSearchQuery(query, context)));
  return [...outcomes, ...rateLimitedOutcomes(input.queries.slice(allowedItems), retryAfterSeconds)];
}

function renderResult(result: SearchResultView, rank: number, firstSeen: string | undefined): string {
  if (firstSeen) {
    return `${rank}. Duplicate of ${firstSeen} (id ${result.id})`;
  }
  const lines = [`${rank}. ${result.heading}`, `   ${result.metadata}`, ...(result.snippet ? [`   > ${result.snippet}`] : [])];
  return lines.join("\n");
}

function renderOutcome(outcome: QueryOutcome, queryNumber: number, firstSeenByKey: Map<string, string>): string {
  const heading = `## Query ${queryNumber}: ${outcome.description}`;
  switch (outcome.status) {
    case "invalid":
      return `${heading}\nNot run: ${outcome.reason}`;
    case "rate_limited":
      return `${heading}\nNot run: rate limit reached. Retry in ${formatRetryAfter(outcome.retryAfterSeconds)}.`;
    case "ok": {
      const results = outcome.results.map((result, index) => {
        const rendered = renderResult(result, index + 1, firstSeenByKey.get(result.key));
        if (!firstSeenByKey.has(result.key)) {
          firstSeenByKey.set(result.key, `query ${queryNumber}, result ${index + 1}`);
        }
        return rendered;
      });
      const more = outcome.nextCursor
        ? `More results: repeat this query with cursor "${outcome.nextCursor}".`
        : "No more results.";
      return [heading, `${outcome.total} matches.`, ...results, more].join("\n");
    }
  }
}

function renderSearch(outcomes: QueryOutcome[]): string {
  const firstSeenByKey = new Map<string, string>();
  return outcomes.map((outcome, index) => renderOutcome(outcome, index + 1, firstSeenByKey)).join(ITEM_SEPARATOR);
}

export const searchOperation = defineAgentApiOperation({
  name: "search",
  title: "Search LessWrong",
  description: `Search LessWrong and Alignment Forum posts, comments, users, wiki tags and sequences. Send up to ${MAX_QUERIES} queries in one call, each with its own filters (author, tag, post, date range, karma, Alignment Forum) and sort (relevance, karma, newest, oldest). Results are compact, with links and IDs; read them in full with fetch. A result already listed by an earlier query in the same call is marked as a duplicate. Each query counts once against the rate limit.`,
  inputSchema,
  countItems: input => input.queries.length,
  run: (input, { context, allowedItems, retryAfterSeconds }) => search(input, context, allowedItems, retryAfterSeconds),
  render: renderSearch,
});
