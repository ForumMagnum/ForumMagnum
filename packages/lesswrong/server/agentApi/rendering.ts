import type { ForumTypeString } from "@/lib/instanceSettings";
import { makeMarkdownLinksAbsolute } from "@/server/markdownApi/markdownLinks";
import { truncateMarkdown } from "@/server/markdownApi/markdownTruncation";

export const EXCERPT_CHARS = 1000;
export const ITEM_SEPARATOR = "\n\n---\n\n";

export interface ContentSlice {
  markdown: string
  start: number
  end: number
  total: number
}

type ContentMode = "summary" | "excerpt" | "full";

interface SliceOptions {
  mode: Exclude<ContentMode, "summary">
  excerptChars: number
  maxChars: number
  offset: number
}

export function sliceMarkdown(rawMarkdown: string, forumType: ForumTypeString, options: SliceOptions): ContentSlice {
  const markdown = makeMarkdownLinksAbsolute(rawMarkdown, forumType);
  if (options.mode === "excerpt") {
    const excerpt = truncateMarkdown(markdown, options.excerptChars);
    return { markdown: excerpt, start: 0, end: excerpt.length, total: markdown.length };
  }
  const start = Math.min(options.offset, markdown.length);
  const end = Math.min(start + options.maxChars, markdown.length);
  return { markdown: markdown.slice(start, end), start, end, total: markdown.length };
}

export function renderContentSlice(slice: ContentSlice, continuation: string): string {
  if (slice.start === 0 && slice.end >= slice.total) {
    return slice.markdown;
  }
  return `${slice.markdown}\n\n[Characters ${slice.start}–${slice.end} of ${slice.total}. ${continuation}]`;
}

export function formatDate(date: Date | string): string {
  return new Date(date).toISOString().slice(0, 10);
}

export function displayNameOrAnonymous(user: { displayName: string } | null | undefined): string {
  return user?.displayName ?? "[anonymous]";
}

export function agreementScore(extendedScore: unknown): number | null {
  if (typeof extendedScore !== "object" || extendedScore === null || !("agreement" in extendedScore)) {
    return null;
  }
  return typeof extendedScore.agreement === "number" ? extendedScore.agreement : null;
}

export function joinMetadata(parts: Array<string | null | false | undefined>): string {
  return parts.filter((part): part is string => !!part).join(" | ");
}
