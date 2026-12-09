import React, { useEffect, useRef } from 'react';
import classNames from 'classnames';
import { useStyles } from '@/components/hooks/useStyles';
import { SearchIndexCollectionName } from '@/lib/search/searchUtil';
import { SearchBarHit, hitKey } from './useSearchResults';
import type { Search } from './useSearch';
import { summarizeSearchFilters } from './SearchPageFilters';
import { allTime } from '@/lib/search/searchFilters';
import { searchKindOfHit } from './SearchKindBar';
import { searchPageStyles } from './searchPageStyles';
import ErrorBoundary from '../common/ErrorBoundary';
import ExpandedUsersSearchHit from './ExpandedUsersSearchHit';
import ExpandedPostsSearchHit from './ExpandedPostsSearchHit';
import ExpandedCommentsSearchHit from './ExpandedCommentsSearchHit';
import ExpandedTagsSearchHit from './ExpandedTagsSearchHit';
import ExpandedSequencesSearchHit from './ExpandedSequencesSearchHit';

const hitComponents: Record<SearchIndexCollectionName, React.ComponentType<{hit: SearchBarHit, icon?: React.ReactNode, compact?: boolean}>> = {
  Users: ExpandedUsersSearchHit,
  Posts: ExpandedPostsSearchHit,
  Comments: ExpandedCommentsSearchHit,
  Tags: ExpandedTagsSearchHit,
  Sequences: ExpandedSequencesSearchHit,
};

interface SearchResultsRowProps {
  hit: SearchBarHit;
  position: number;
  selected: boolean;
  compact: boolean;
  selectHit: Search["selectHit"];
}

const SearchResultsRow = React.memo(function SearchResultsRow({hit, position, selected, compact, selectHit}: SearchResultsRowProps) {
  const classes = useStyles(searchPageStyles);
  const kind = searchKindOfHit(hit);
  if (!kind) return null;
  const Component = hitComponents[kind.type];
  return <ErrorBoundary>
    <div className={classes.result} data-search-key={hitKey(hit)} data-selected={selected || undefined} onClickCapture={(event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('button')) return;
      selectHit(kind.type, hit, position);
    }}>
      <Component hit={hit} compact={compact} icon={
        <span className={classes.resultIcon} role="img" aria-label={kind.label}><kind.Icon /></span>
      } />
    </div>
  </ErrorBoundary>;
});

interface SearchPageResultsProps {
  search: Search;
  compact: boolean;
  scrollRoot: React.RefObject<HTMLElement | null> | null;
}

export default function SearchPageResults({search, compact, scrollRoot}: SearchPageResultsProps) {
  const classes = useStyles(searchPageStyles);
  const sentinel = useRef<HTMLDivElement>(null);
  const {state, loadMore} = search.results;
  const hits = state.t === 'Idle' ? [] : state.hits;
  const total = state.t === 'Idle' ? null : state.total;
  const canLoadMore = state.t === 'Loaded' && state.hasMore;
  const {selectHit, resultsRef, setFilters, clearFilters} = search;
  const {hasDateFilter, hasFilters} = summarizeSearchFilters(search.state);

  useEffect(() => {
    const target = sentinel.current;
    if (!target || !canLoadMore) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadMore();
    }, {root: scrollRoot?.current ?? null, rootMargin: "0px 0px 400px 0px"});
    observer.observe(target);
    return () => observer.disconnect();
  }, [canLoadMore, loadMore, scrollRoot]);

  return (
    <div className={classes.resultsContent}>
      <ErrorBoundary>
        {total !== null && <div className={classes.resultCount} aria-live="polite">
          <span><strong>{total.toLocaleString()}</strong> result{total === 1 ? '' : 's'}</span>
        </div>}
        <div ref={resultsRef} role="group" aria-label="Search results" aria-busy={state.t === 'Loading'}>
          {hits.map((hit, position) => <SearchResultsRow
            key={hitKey(hit)}
            hit={hit}
            position={position}
            selected={hitKey(hit) === search.navigation.selectedKey}
            compact={compact}
            selectHit={selectHit}
          />)}
        </div>
        <div ref={sentinel} />
        {state.t === 'Loading' && <div className={classes.status} role="status">Loading results…</div>}
        {state.t === 'Failed' && <div className={classes.status} role="status">
          Could not load results. <button type="button" onClick={loadMore}>Try again</button>
        </div>}
        {state.t === 'Loaded' && !hits.length && <div className={classes.status}>
          <div>No results found. Try a broader query or remove a filter.</div>
          {hasDateFilter && <button type="button" className={classes.clearFilters} onClick={() => setFilters({dateRange: allTime})}>Remove timeframe</button>}
          {hasFilters && <button type="button" className={classNames(classes.clearFilters, classes.clearFiltersButton)} onClick={clearFilters}>Clear filters</button>}
        </div>}
      </ErrorBoundary>
    </div>
  );
}
