import type { ForumTypeString } from "@/lib/instanceSettings";
import type { NamesAttachedReactionsScore } from "@/lib/voting/namesAttachedReactions";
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

export type ContentMode = "summary" | "excerpt" | "full";

interface SliceOptions {
  mode: Exclude<ContentMode, "summary">
  excerptChars: number
  maxChars: number | null
  offset: number
}

export function sliceMarkdown(rawMarkdown: string, forumType: ForumTypeString, options: SliceOptions): ContentSlice {
  const markdown = makeMarkdownLinksAbsolute(rawMarkdown, forumType);
  if (options.mode === "excerpt") {
    const excerpt = truncateMarkdown(markdown, options.excerptChars);
    return { markdown: excerpt, start: 0, end: excerpt.length, total: markdown.length };
  }
  const start = Math.min(options.offset, markdown.length);
  const end = options.maxChars === null ? markdown.length : Math.min(start + options.maxChars, markdown.length);
  return { markdown: markdown.slice(start, end), start, end, total: markdown.length };
}

/** The smaller of two character limits, where null means no limit. */
export function minLimit(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.min(a, b);
}

/** What is left of a response's character budget after spending `used`. */
export function remainingBudget(budget: number | null, used: number): number | null {
  return budget === null ? null : Math.max(0, budget - used);
}

export function renderContentSlice(slice: ContentSlice): string {
  if (slice.start === 0 && slice.end >= slice.total) {
    return slice.markdown;
  }
  const position = `Characters ${slice.start}–${slice.end} of ${slice.total}`;
  const continuation = slice.end < slice.total ? `; continue from offset ${slice.end}` : "";
  return `${slice.markdown}\n\n[${position}${continuation}.]`;
}

/** For content shown inside a listing, which can't be continued by offset: the item's own link reads the rest. */
export function renderExcerpt(slice: ContentSlice): string {
  if (slice.end >= slice.total) {
    return slice.markdown;
  }
  return `${slice.markdown}\n\n[First ${slice.end} of ${slice.total} characters; fetch the item for the rest.]`;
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

export interface ReactionCount {
  name: string
  count: number
  quote: string | null
}

const reactionWeights = { created: 1, seconded: 1, disagreed: -1 } as const;

/**
 * Net count of each reaction, separately for the whole item and for each
 * quoted passage, as the site shows them. Reactions that net to zero or less
 * are left out.
 */
export function countReactions(extendedScore: NamesAttachedReactionsScore | null | undefined): ReactionCount[] {
  const counts = new Map<string, ReactionCount>();
  for (const [name, reactions] of Object.entries(extendedScore?.reacts ?? {})) {
    for (const reaction of reactions ?? []) {
      const quotes = reaction.quotes?.length ? reaction.quotes : [null];
      for (const quote of quotes) {
        const key = `${name}\u0000${quote ?? ""}`;
        const previous = counts.get(key)?.count ?? 0;
        counts.set(key, { name, quote, count: previous + (reactionWeights[reaction.reactType] ?? 0) });
      }
    }
  }
  return [...counts.values()]
    .filter(reaction => reaction.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

const QUOTE_DISPLAY_CHARS = 180;

export function renderReactions(reactions: ReactionCount[]): string | null {
  if (!reactions.length) {
    return null;
  }
  const rendered = reactions.map(({ name, count, quote }) => {
    const onQuote = quote ? ` on "${quote.replaceAll("\n", " ").slice(0, QUOTE_DISPLAY_CHARS)}"` : "";
    return `${name} ×${count}${onQuote}`;
  });
  return `Reactions: ${rendered.join(", ")}`;
}

export function joinMetadata(parts: Array<string | null | false | undefined>): string {
  return parts.filter((part): part is string => !!part).join(" | ");
}
