import { z } from "zod";
import { TupleSet, UnionOf } from "../utils/typeGuardUtils";
import type { SearchIndexCollectionName } from "./searchUtil";

export const searchEventFilters = new TupleSet(["include", "exclude", "only"] as const);
export type SearchEventFilter = UnionOf<typeof searchEventFilters>;
export type SearchTagMatch = "any" | "all";

export const maxSearchFilterIds = 50;
export const maxMinKarmaDigits = 7;

/** The kinds whose hits show a karma score. A sequence has none of its own. */
const searchKindsWithKarma: SearchIndexCollectionName[] = ["Posts", "Comments", "Tags", "Users"];

export function searchKindHasKarma(kind: SearchIndexCollectionName): boolean {
  return searchKindsWithKarma.includes(kind);
}

/** Whether a karma filter means anything for the chosen kinds, where none chosen means all of them */
export function karmaFilterApplies(kinds: SearchIndexCollectionName[]): boolean {
  return !kinds.length || kinds.some(searchKindHasKarma);
}

const searchPageParameterNames = ["query", "search", "kinds", "contentType", "tags", "tagMatch", "events", "authors", "types", "minKarma", "past", "from", "to"];

/** List parameters can have an index, as in "tags[0]" */
export function isSearchPageParameter(name: string): boolean {
  return searchPageParameterNames.includes(name.replace(/\[\d*\]$/, ""));
}

export const searchDatePeriods = new TupleSet(["day", "week", "month", "year"] as const);
export type SearchDatePeriod = UnionOf<typeof searchDatePeriods>;

const dayMs = 24 * 60 * 60 * 1000;
const searchDatePeriodDays: Record<SearchDatePeriod, number> = {day: 1, week: 7, month: 30, year: 365};

export type SearchDateRange =
  | {t: "All"}
  | {t: "Past", period: SearchDatePeriod}
  | {t: "Range", start?: number, end?: number};

export const allTime: SearchDateRange = {t: "All"};

export interface SearchFilterState {
  tagIds: string[];
  tagMatch: SearchTagMatch;
  events: SearchEventFilter;
  authorIds: string[];
  minKarma?: number;
  dateRange: SearchDateRange;
}

export const defaultSearchFilters: SearchFilterState = {
  tagIds: [],
  tagMatch: "any",
  events: "exclude",
  authorIds: [],
  dateRange: allTime,
};

const documentIdSchema = z.string().max(64);

export const searchFilterParamsSchema = z.object({
  tagIds: z.optional(z.array(documentIdSchema).max(maxSearchFilterIds)),
  tagMatch: z.optional(z.enum(["any", "all"])),
  authorIds: z.optional(z.array(documentIdSchema).max(maxSearchFilterIds)),
  events: z.optional(z.enum(["exclude", "only"])),
  minKarma: z.optional(z.number().int().nonnegative()),
  publishedAfter: z.optional(z.number().int()),
  publishedBefore: z.optional(z.number().int()),
  af: z.optional(z.literal(true)),
});

export type SearchFilterParams = z.infer<typeof searchFilterParamsSchema>;

function publishedBounds(dateRange: SearchDateRange, now: number): Pick<SearchFilterParams, "publishedAfter" | "publishedBefore"> {
  switch (dateRange.t) {
    case "All":
      return {};
    case "Past":
      return {publishedAfter: now - (searchDatePeriodDays[dateRange.period] * dayMs)};
    case "Range":
      return {publishedAfter: dateRange.start, publishedBefore: dateRange.end};
  }
}

export function searchFiltersToParams(filters: SearchFilterState, now: number, af: boolean): SearchFilterParams {
  const {tagIds, tagMatch, events, authorIds, minKarma, dateRange} = filters;
  return {
    tagIds: tagIds.length ? tagIds : undefined,
    tagMatch: tagIds.length ? tagMatch : undefined,
    authorIds: authorIds.length ? authorIds : undefined,
    events: events === "include" ? undefined : events,
    minKarma,
    ...publishedBounds(dateRange, now),
    af: af ? true : undefined,
  };
}
