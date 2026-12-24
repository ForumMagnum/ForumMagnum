import { filterNonnull } from "@/lib/utils/typeGuardUtils";
import { formatMarkdownDate } from "@/server/markdownComponents/MarkdownDate";
import type { PublicSearchResult, SearchResultType } from "@/server/search/publicSearch";

interface SearchResultsSection {
  type: SearchResultType;
  results: PublicSearchResult[];
  totalCount: number | null;
}

interface SearchResultsMarkdownOptions {
  query: string;
  summary: string[];
  page: number;
  sections: SearchResultsSection[];
  countLabel: string;
}

export function trimAndCollapseWhitespace(value: string): string {
  return value.replaceAll(/\s+/g, " ").trim();
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trimEnd()}...`;
}

function escapeMarkdown(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");
}

function formatListItem(title: string, markdownUrl: string | null, details?: string[]): string {
  const safeTitle = escapeMarkdown(title);
  const detailText = details && details.length > 0 ? ` - ${details.join(" | ")}` : "";
  const linkedTitle = markdownUrl ? `[${safeTitle}](${markdownUrl})` : safeTitle;
  return `- ${linkedTitle}${detailText}`;
}

function getResultTitle(hit: SearchDocument, type: SearchResultType): string {
  if (type === "posts") return hit.title ?? "Untitled post";
  if (type === "comments") return `Comment on ${hit.postTitle ?? hit.tagName ?? "LessWrong"}`;
  if (type === "tags") return hit.name ?? "Untitled tag";
  if (type === "users") return hit.displayName ?? hit.username ?? hit.slug ?? "User";
  if (type === "sequences") return hit.title ?? "Untitled sequence";
  return hit.title ?? hit.name ?? hit._id;
}

function getResultMarkdownUrl(hit: SearchDocument, type: SearchResultType): string | null {
  if (type === "posts") return `/api/post/${hit._id}`;
  if (type === "comments") {
    const postExists = typeof hit.postSlug === "string";
    if (postExists) return `/api/post/${hit.postSlug || hit.postId}/comments/${hit._id}`;
    if (hit.tagSlug) return `/w/${hit.tagSlug}/discussion#${hit._id}`;
    return null;
  }
  if (type === "tags") return `/api/tag/${hit.slug}`;
  if (type === "users") return `/api/user/${hit.slug}`;
  return `/api/sequence/${hit._id}`;
}

function getResultDetails({ hit, type, snippet }: PublicSearchResult): string[] {
  const snippetDetail = snippet ? `snippet: ${truncate(snippet, 220)}` : null;
  if (type === "posts") {
    const details = [
      hit.authorDisplayName ? `author: ${hit.authorDisplayName}` : null,
      Number.isFinite(hit.baseScore) ? `karma: ${hit.baseScore}` : null,
      hit.postedAt ? `date: ${formatMarkdownDate(hit.postedAt)}` : null,
    ];
    return details.filter((value): value is string => !!value);
  }
  if (type === "comments") {
    return filterNonnull([
      hit.authorDisplayName ? `author: ${hit.authorDisplayName}` : null,
      Number.isFinite(hit.baseScore) ? `karma: ${hit.baseScore}` : null,
      hit.postedAt ? `date: ${formatMarkdownDate(hit.postedAt)}` : null,
      snippetDetail,
    ]);
  }
  if (type === "users") {
    return filterNonnull([
      Number.isFinite(hit.karma) ? `karma: ${hit.karma}` : null,
      snippet ? `bio: ${truncate(snippet, 180)}` : null,
    ]);
  }
  return filterNonnull([snippetDetail]);
}

function getSectionTitle(type: SearchResultType): string {
  if (type === "posts") return "Posts";
  if (type === "comments") return "Comments";
  if (type === "tags") return "Wikitags";
  if (type === "users") return "Users";
  return "Sequences";
}

function formatSection({ type, results, totalCount }: SearchResultsSection, countLabel: string): string[] {
  const count = totalCount === null ? "" : ` (${totalCount} ${countLabel})`;
  const sectionHeader = [`## ${getSectionTitle(type)}${count}`, ""];
  if (results.length === 0) {
    return [...sectionHeader, "_No results._", ""];
  }
  const formattedHits = results.map((result) => formatListItem(
    getResultTitle(result.hit, type),
    getResultMarkdownUrl(result.hit, type),
    getResultDetails(result),
  ));
  return [...sectionHeader, ...formattedHits, ""];
}

export function formatSearchResults({ query, summary, page, sections, countLabel }: SearchResultsMarkdownOptions): string {
  const htmlSearchPath = `/search?search=${encodeURIComponent(query)}`;
  return [
    `# Search Results: ${query}`,
    "",
    `- Query: \`${query}\``,
    ...summary,
    `- Page: ${page} (the first page is 0)`,
    `- HTML search page: [${htmlSearchPath}](${htmlSearchPath})`,
    "- Markdown docs/search endpoint: [/api/search](/api/search)",
    "",
    ...sections.flatMap(section => formatSection(section, countLabel)),
  ].join("\n");
}
