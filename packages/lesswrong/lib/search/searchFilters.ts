import { z } from "zod";
import { TupleSet, UnionOf } from "../utils/typeGuardUtils";

export const searchEventFilters = new TupleSet(["include", "exclude", "only"] as const);
export type SearchEventFilter = UnionOf<typeof searchEventFilters>;
export type SearchTagMatch = "any" | "all";

export const maxSearchFilterIds = 50;

const searchPageParameterNames = ["query", "search", "kinds", "contentType", "tags", "tagMatch", "events", "authors", "types", "past", "from", "to"];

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
  publishedAfter: z.optional(z.number().int()),
  publishedBefore: z.optional(z.number().int()),
  af: z.optional(z.literal(true)),
});

export type SearchFilterParams = z.infer<typeof searchFilterParamsSchema>;

/** What to leave out of a search. Users and sequences are never left out. */
export interface SearchExclusions {
  authorIds: string[];
  tagIds: string[];
  postIds: string[];
  commentIds: string[];
}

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
  const {tagIds, tagMatch, events, authorIds, dateRange} = filters;
  return {
    tagIds: tagIds.length ? tagIds : undefined,
    tagMatch: tagIds.length ? tagMatch : undefined,
    authorIds: authorIds.length ? authorIds : undefined,
    events: events === "include" ? undefined : events,
    ...publishedBounds(dateRange, now),
    af: af ? true : undefined,
  };
}
