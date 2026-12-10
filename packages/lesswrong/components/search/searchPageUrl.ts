import { SearchIndexCollectionName, collectionIsSearchIndexed } from "@/lib/search/searchUtil";
import { useSubscribedLocation } from "@/lib/routeUtil";
import {
  SearchDateRange,
  SearchFilterState,
  allTime,
  searchDatePeriods,
  SearchEventFilter,
  SearchPostType,
  defaultSearchFilters,
  defaultSearchPostTypes,
  isDefaultSearchPostTypes,
  maxSearchFilterIds,
  searchEventFilters,
  searchPostTypes,
} from "@/lib/search/searchFilters";
import mapKeys from "lodash/mapKeys";
import pickBy from "lodash/pickBy";

export interface SearchPageState {
  query: string;
  kinds: SearchIndexCollectionName[];
  filters: SearchFilterState;
}

const listParameterNames = new Set(["kinds", "contentType", "tags", "authors", "types"]);

const searchParameterNames = ["query", "search", "kinds", "contentType", "tags", "tagMatch", "events", "authors", "types", "past", "from", "to"];

const searchModalOpenParam = "searchOpen";

export function isSearchModalOpen(search: string): boolean {
  return new URLSearchParams(search).get(searchModalOpenParam) === "1";
}

function searchParamPrefix(presentation: "page" | "modal"): string {
  return presentation === "modal" ? "search." : "";
}

function searchPageParamKeys(params: URLSearchParams, presentation: "page" | "modal"): string[] {
  const prefix = searchParamPrefix(presentation);
  return [...params.keys()].filter(key => key.startsWith(prefix)
    && searchParameterNames.includes(key.slice(prefix.length).replace(/\[\d*\]$/, "")));
}

export function hasSearchPageParams(search: string, presentation: "page" | "modal"): boolean {
  return searchPageParamKeys(new URLSearchParams(search), presentation).length > 0;
}

export function withSearchModalOpen(search: string, open: boolean): string {
  const params = new URLSearchParams(search);
  if (open) {
    params.set(searchModalOpenParam, "1");
  } else {
    params.delete(searchModalOpenParam);
    for (const key of searchPageParamKeys(params, "modal")) params.delete(key);
  }
  return params.toString();
}

export function useIsSearchModalOpen(): boolean {
  return useSubscribedLocation(({location}) => isSearchModalOpen(location.search));
}

export function mergeSearchPageParams(search: string, state: SearchPageState, presentation: "page" | "modal" = "page"): string {
  const prefix = searchParamPrefix(presentation);
  const params = new URLSearchParams(search);
  const written = mapKeys(searchPageStateToQuery(state), (_value, key) => `${prefix}${key}`);
  for (const key of searchPageParamKeys(params, presentation)) {
    if (!(key in written)) params.delete(key);
  }
  for (const [key, value] of Object.entries(written)) params.set(key, value);
  return params.toString();
}

export function searchPageParamsKey(search: string, presentation: "page" | "modal"): string {
  return new URLSearchParams(searchPageStateToQuery(searchPageStateFromSearch(search, presentation))).toString();
}

export function searchPageStateFromSearch(search: string, presentation: "page" | "modal"): SearchPageState {
  const prefix = searchParamPrefix(presentation);
  const query: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(search)) {
    if (!key.startsWith(prefix)) continue;
    const name = key.slice(prefix.length).replace(/\[\d*\]$/, "");
    if (!(name in query)) {
      query[name] = value;
    } else if (listParameterNames.has(name)) {
      query[name] = `${query[name]},${value}`;
    }
  }
  return searchPageStateFromQuery(query);
}

function readIdList(query: Record<string, string | undefined>, key: string): string[] {
  return [...new Set(splitList(query[key]))].slice(0, maxSearchFilterIds);
}

function splitList(value: string | undefined): string[] {
  return value ? value.split(",").filter(item => item.length > 0) : [];
}

const dayBoundSuffix = (end: boolean) => end ? "T23:59:59.999Z" : "T00:00:00.000Z";

function parseDateBound(value: string | undefined, end: boolean): number | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}\.\d{3}Z)?$/.test(value)) return undefined;
  const iso = value.length === 10 ? value + dayBoundSuffix(end) : value;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? ms : undefined;
}

function formatDateBound(ms: number, end: boolean): string {
  const iso = new Date(ms).toISOString();
  return iso.endsWith(dayBoundSuffix(end)) ? iso.slice(0, 10) : iso;
}

function parseDateRange(past: string | undefined, from: string | undefined, to: string | undefined): SearchDateRange {
  if (past !== undefined && searchDatePeriods.has(past)) return {t: "Past", period: past};
  const start = parseDateBound(from, false);
  const end = parseDateBound(to, true);
  if (start === undefined && end === undefined) return allTime;
  if (start !== undefined && end !== undefined && start > end) return allTime;
  return {t: "Range", start, end};
}

function parseEventFilter(value: string | undefined): SearchEventFilter {
  return value !== undefined && searchEventFilters.has(value) ? value : defaultSearchFilters.events;
}

function searchPageStateFromQuery(query: Record<string, string | undefined>): SearchPageState {
  const kinds = splitList(query.kinds ?? query.contentType).filter(collectionIsSearchIndexed);
  const postTypes = splitList(query.types).filter((type): type is SearchPostType => searchPostTypes.has(type));
  return {
    query: query.query ?? query.search ?? "",
    kinds,
    filters: {
      tagIds: readIdList(query, "tags"),
      tagMatch: query.tagMatch === "all" ? "all" : "any",
      events: parseEventFilter(query.events),
      authorIds: readIdList(query, "authors"),
      postTypes: postTypes.length ? postTypes : defaultSearchPostTypes,
      dateRange: parseDateRange(query.past, query.from, query.to),
    },
  };
}

export function searchPageStateToQuery(state: SearchPageState): Record<string, string> {
  const {filters} = state;
  return pickBy({
    query: state.query,
    kinds: state.kinds.join(","),
    tags: filters.tagIds.join(","),
    tagMatch: filters.tagMatch === "all" ? "all" : undefined,
    events: filters.events === defaultSearchFilters.events ? undefined : filters.events,
    authors: filters.authorIds.join(","),
    types: isDefaultSearchPostTypes(filters.postTypes) ? undefined : filters.postTypes.join(","),
    ...dateRangeToQuery(filters.dateRange),
  }, (value): value is string => !!value);
}

function dateRangeToQuery(dateRange: SearchDateRange): Record<"past" | "from" | "to", string | undefined> {
  switch (dateRange.t) {
    case "All":
      return {past: undefined, from: undefined, to: undefined};
    case "Past":
      return {past: dateRange.period, from: undefined, to: undefined};
    case "Range":
      return {
        past: undefined,
        from: dateRange.start !== undefined ? formatDateBound(dateRange.start, false) : undefined,
        to: dateRange.end !== undefined ? formatDateBound(dateRange.end, true) : undefined,
      };
  }
}
