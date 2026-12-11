import React, { RefObject, useLayoutEffect, useRef } from 'react';
import UserGroupIcon from '@heroicons/react/24/outline/UserGroupIcon';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { SearchDateRange, SearchEventFilter, allTime, defaultSearchFilters, defaultSearchPostTypes, isDefaultSearchPostTypes } from '@/lib/search/searchFilters';
import { SearchPageState } from './searchPageUrl';
import type { Search } from './useSearch';
import SearchFilterRow from './SearchFilterRow';
import SearchAuthorsBar from './SearchAuthorsBar';
import SearchWikitagsBar from './SearchWikitagsBar';
import SearchSegmentedControl, { SearchSegment, foldSegmentsBelow } from './SearchSegmentedControl';
import SearchPostTypeBar from './SearchPostTypeBar';
import SearchDatePresetsBar from './SearchDatePresetsBar';
import SearchTextButton from './SearchTextButton';
import { useIsAboveBreakpoint } from '@/components/hooks/useScreenWidth';

const styles = defineStyles("SearchPageFilters", () => ({
  postTypes: {flexWrap: "wrap"},
  // The three event choices measure about 250px side by side.
  events: foldSegmentsBelow(264),
}));

const eventSegments: SearchSegment<SearchEventFilter>[] = [
  {value: "exclude", label: "No events"},
  {value: "include", label: "With events"},
  {value: "only", label: "Only events"},
];

function formatDateBound(ms: number | undefined, fallback: string): string {
  return ms === undefined ? fallback : new Date(ms).toISOString().slice(0, 10);
}

// A custom range is spelled out beside the label.
function summarizeDateRange(dateRange: SearchDateRange): string | undefined {
  return dateRange.t === "Range"
    ? `${formatDateBound(dateRange.start, "Beginning")} – ${formatDateBound(dateRange.end, "Today")}`
    : undefined;
}

export function summarizeSearchFilters(state: SearchPageState) {
  const {dateRange} = state.filters;
  const hasDateFilter = dateRange.t !== "All";
  const hasPostFilter = state.filters.postTypes.length > 0 && !isDefaultSearchPostTypes(state.filters.postTypes);
  const hasPanelFilters = hasDateFilter || hasPostFilter || state.filters.events !== defaultSearchFilters.events || !!state.filters.tagIds.length || !!state.filters.authorIds.length;
  const hasFilters = hasPanelFilters || !!state.kinds.length;
  return {hasDateFilter, hasPostFilter, hasPanelFilters, hasFilters, dateSummary: summarizeDateRange(dateRange)};
}

export const searchFilterPanelDurationMs = 320;
export const searchFilterPanelEasing = 'cubic-bezier(0.2, 0, 0, 1)';

/** Folds the panel open and shut where it opens above the hits instead of beside them. */
function useFoldAnimation(ref: RefObject<HTMLElement | null>, open: boolean, enabled: boolean) {
  const wasOpen = useRef(open);
  useLayoutEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    const element = ref.current;
    if (!element || !enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const height = `${element.scrollHeight}px`;
    const animation = element.animate(
      {height: open ? ['0px', height] : [height, '0px'], overflow: ['hidden', 'hidden']},
      {duration: searchFilterPanelDurationMs, easing: searchFilterPanelEasing},
    );
    return () => animation.cancel();
  }, [ref, open, enabled]);
}

export default function SearchPageFilters({search, className, onWheel}: {search: Search, className: string, onWheel?: React.WheelEventHandler<HTMLElement>}) {
  const classes = useStyles(styles);
  const {state, setFilters, clearFilters, filterPanel} = search;
  const {hasDateFilter, hasPostFilter, hasFilters, dateSummary} = summarizeSearchFilters(state);
  const isDesktop = useIsAboveBreakpoint('md');
  const asideRef = useRef<HTMLElement>(null);
  useFoldAnimation(asideRef, filterPanel.open, !isDesktop);
  return (
    <aside ref={asideRef} id={filterPanel.id} className={className} hidden={!filterPanel.open} aria-label="Search options" onWheel={onWheel}>
      <div>
        <SearchFilterRow label="Timeframe" summary={dateSummary} active={hasDateFilter} onReset={() => setFilters({dateRange: allTime})}>
          <SearchDatePresetsBar value={state.filters.dateRange} onChange={(dateRange) => setFilters({dateRange})} />
        </SearchFilterRow>
        <SearchFilterRow label="Author" active={!!state.filters.authorIds.length} onReset={() => setFilters({authorIds: []})}>
          <SearchAuthorsBar authorIds={state.filters.authorIds} onChange={(authorIds) => setFilters({authorIds})} />
        </SearchFilterRow>
        <SearchFilterRow label="Wikitags" active={!!state.filters.tagIds.length} onReset={() => setFilters({tagIds: [], tagMatch: "any"})}>
          <SearchWikitagsBar match={state.filters.tagMatch} onMatchChange={(tagMatch) => setFilters({tagMatch})} tagIds={state.filters.tagIds} onChange={(tagIds) => setFilters({tagIds})} />
        </SearchFilterRow>
        <SearchFilterRow label="Events" active={state.filters.events !== defaultSearchFilters.events} onReset={() => setFilters({events: defaultSearchFilters.events})}>
          <SearchSegmentedControl label="Events" segments={eventSegments} value={state.filters.events} onChange={(events) => setFilters({events})} fullWidth
            folded={{Icon: UserGroupIcon, className: classes.events}} />
        </SearchFilterRow>
        <SearchFilterRow label="Post types" active={hasPostFilter} onReset={() => setFilters({postTypes: defaultSearchPostTypes})}>
          <SearchPostTypeBar className={classes.postTypes} selected={state.filters.postTypes} onChange={(postTypes) => setFilters({postTypes})} />
        </SearchFilterRow>
        {hasFilters && <SearchTextButton emphasized onClick={clearFilters}>Clear filters</SearchTextButton>}
      </div>
    </aside>
  );
}
