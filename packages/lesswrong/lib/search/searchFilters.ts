import { z } from "zod";
import { TupleSet, UnionOf } from "../utils/typeGuardUtils";

/**
 * Kinds of non-event posts. Events are selected by the event filter alone: the
 * post-type filter lets every event through, so "Questions" with events
 * included means questions plus all events.
 */
export const searchPostTypeValues = ["article", "question", "linkpost"] as const;
export const searchPostTypes = new TupleSet(searchPostTypeValues);
export type SearchPostType = UnionOf<typeof searchPostTypes>;

export const searchPostTypeLabels: Record<SearchPostType, string> = {
  article: "Articles",
  question: "Questions",
  linkpost: "Link posts",
};

export const searchEventFilters = new TupleSet(["include", "exclude", "only"] as const);
export type SearchEventFilter = UnionOf<typeof searchEventFilters>;
export type SearchTagMatch = "any" | "all";

export const defaultSearchPostTypes: SearchPostType[] = [...searchPostTypeValues];

/** The most IDs of one kind (authors, wikitags) a search can filter by */
export const maxSearchFilterIds = 50;

export const searchDatePeriods = new TupleSet(["day", "week", "month", "year"] as const);
export type SearchDatePeriod = UnionOf<typeof searchDatePeriods>;

const dayMs = 24 * 60 * 60 * 1000;
const searchDatePeriodDays: Record<SearchDatePeriod, number> = {day: 1, week: 7, month: 30, year: 365};

/** A relative period is resolved against the clock when the search starts; a range is in epoch milliseconds */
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
  postTypes: SearchPostType[];
  dateRange: SearchDateRange;
}

export const defaultSearchFilters: SearchFilterState = {
  tagIds: [],
  tagMatch: "any",
  events: "exclude",
  authorIds: [],
  postTypes: defaultSearchPostTypes,
  dateRange: allTime,
};

export const searchFilterParamsSchema = z.object({
  tagIds: z.optional(z.array(z.string()).max(maxSearchFilterIds)),
  tagMatch: z.optional(z.enum(["any", "all"])),
  authorIds: z.optional(z.array(z.string()).max(maxSearchFilterIds)),
  postTypes: z.optional(z.array(z.enum(searchPostTypeValues)).max(searchPostTypeValues.length)),
  events: z.optional(z.enum(["exclude", "only"])),
  publishedAfter: z.optional(z.number().int()),
  publishedBefore: z.optional(z.number().int()),
  af: z.optional(z.literal(true)),
});

export type SearchFilterParams = z.infer<typeof searchFilterParamsSchema>;

export function isDefaultSearchPostTypes(types: SearchPostType[]): boolean {
  return types.length === defaultSearchPostTypes.length && types.every(type => defaultSearchPostTypes.includes(type));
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
  const {tagIds, tagMatch, events, authorIds, postTypes, dateRange} = filters;
  return {
    tagIds: tagIds.length ? tagIds : undefined,
    tagMatch: tagIds.length ? tagMatch : undefined,
    authorIds: authorIds.length ? authorIds : undefined,
    postTypes: postTypes.length && !isDefaultSearchPostTypes(postTypes) ? postTypes : undefined,
    events: events === "include" ? undefined : events,
    ...publishedBounds(dateRange, now),
    af: af ? true : undefined,
  };
}
