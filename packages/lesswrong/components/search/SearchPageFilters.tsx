import React from 'react';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { SearchDateRange, SearchEventFilter, allTime, defaultSearchFilters, defaultSearchPostTypes, isDefaultSearchPostTypes, searchPostTypeLabels } from '@/lib/search/searchFilters';
import { SearchPageState } from './searchPageUrl';
import type { Search } from './useSearch';
import SearchFilterRow from './SearchFilterRow';
import SearchAuthorsBar from './SearchAuthorsBar';
import SearchWikitagsBar from './SearchWikitagsBar';
import SearchSegmentedControl, { SearchSegment } from './SearchSegmentedControl';
import SearchPostTypeBar from './SearchPostTypeBar';
import SearchDatePresetsBar, { searchDatePresetLabels } from './SearchDatePresetsBar';
import SearchTextButton from './SearchTextButton';

const styles = defineStyles("SearchPageFilters", () => ({
  postTypes: {flexWrap: "wrap"},
}));

export const searchFilterPanels = ["time", "authors", "tags", "events", "types"] as const;
export type SearchFilterPanel = typeof searchFilterPanels[number];

const eventFilterSummaries: Record<SearchEventFilter, string> = {
  include: "Included",
  exclude: "Excluded (default)",
  only: "Only events",
};

const eventSegments: SearchSegment<SearchEventFilter>[] = [
  {value: "exclude", label: "Exclude", ariaLabel: "Exclude events"},
  {value: "include", label: "Include", ariaLabel: "Include events"},
  {value: "only", label: "Only events"},
];

function formatDateBound(ms: number | undefined, fallback: string): string {
  return ms === undefined ? fallback : new Date(ms).toISOString().slice(0, 10);
}

function summarizeDateRange(dateRange: SearchDateRange): string {
  switch (dateRange.t) {
    case "All":
      return "All time";
    case "Past":
      return searchDatePresetLabels[dateRange.period].label;
    case "Range":
      return `${formatDateBound(dateRange.start, "Beginning")} – ${formatDateBound(dateRange.end, "Today")}`;
  }
}

export function summarizeSearchFilters(state: SearchPageState) {
  const {dateRange} = state.filters;
  const hasDateFilter = dateRange.t !== "All";
  const hasPostFilter = state.filters.postTypes.length > 0 && !isDefaultSearchPostTypes(state.filters.postTypes);
  const hasFilters = hasDateFilter || hasPostFilter || state.filters.events !== defaultSearchFilters.events || !!state.filters.tagIds.length || !!state.filters.authorIds.length || !!state.kinds.length;
  return {hasDateFilter, hasPostFilter, hasFilters, dateSummary: summarizeDateRange(dateRange)};
}

export default function SearchPageFilters({search, className}: {search: Search, className: string}) {
  const classes = useStyles(styles);
  const {state, setFilters, clearFilters, filterPanel} = search;
  const expanded = (key: SearchFilterPanel) => filterPanel.expanded.includes(key);
  const toggleFilter = filterPanel.toggle;
  const {hasDateFilter, hasPostFilter, hasFilters, dateSummary} = summarizeSearchFilters(state);
  return (
    <aside id={filterPanel.id} className={className} hidden={!filterPanel.open} aria-label="Search options">
      <SearchFilterRow label="Timeframe" summary={dateSummary} active={hasDateFilter} expanded={expanded("time")} onToggle={() => toggleFilter("time")} onReset={() => setFilters({dateRange: allTime})}>
        <SearchDatePresetsBar value={state.filters.dateRange} onChange={(dateRange) => setFilters({dateRange})} />
      </SearchFilterRow>
      <SearchFilterRow label="Author" summary={state.filters.authorIds.length ? `${state.filters.authorIds.length} selected` : "Anyone"} active={!!state.filters.authorIds.length} expanded={expanded("authors")} onToggle={() => toggleFilter("authors")} onReset={() => setFilters({authorIds: []})}>
        <SearchAuthorsBar authorIds={state.filters.authorIds} onChange={(authorIds) => setFilters({authorIds})} />
      </SearchFilterRow>
      <SearchFilterRow label="Wikitags" summary={state.filters.tagIds.length ? `${state.filters.tagIds.length} selected · match ${state.filters.tagMatch}` : "Any wikitag"} active={!!state.filters.tagIds.length} expanded={expanded("tags")} onToggle={() => toggleFilter("tags")} onReset={() => setFilters({tagIds: [], tagMatch: "any"})}>
        <SearchWikitagsBar match={state.filters.tagMatch} onMatchChange={(tagMatch) => setFilters({tagMatch})} tagIds={state.filters.tagIds} onChange={(tagIds) => setFilters({tagIds})} />
      </SearchFilterRow>
      <SearchFilterRow label="Events" summary={eventFilterSummaries[state.filters.events]} active={state.filters.events !== defaultSearchFilters.events} expanded={expanded("events")} onToggle={() => toggleFilter("events")} onReset={() => setFilters({events: defaultSearchFilters.events})}>
        <SearchSegmentedControl label="Events" segments={eventSegments} value={state.filters.events} onChange={(events) => setFilters({events})} fullWidth />
      </SearchFilterRow>
      <SearchFilterRow label="Post types" summary={hasPostFilter ? state.filters.postTypes.map(type => searchPostTypeLabels[type]).join(", ") : "All post types"} active={hasPostFilter} expanded={expanded("types")} onToggle={() => toggleFilter("types")} onReset={() => setFilters({postTypes: defaultSearchPostTypes})}>
        <SearchPostTypeBar className={classes.postTypes} selected={state.filters.postTypes} onChange={(postTypes) => setFilters({postTypes})} />
      </SearchFilterRow>
      {hasFilters && <SearchTextButton emphasized onClick={clearFilters}>Clear filters</SearchTextButton>}
    </aside>
  );
}
