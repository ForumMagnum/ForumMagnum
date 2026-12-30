import React, { useEffect, useRef } from 'react';
import classNames from 'classnames';
import { SearchIndexCollectionName } from '@/lib/search/searchUtil';
import { hitKey } from './useSearchResults';
import type { SearchBarHit } from './searchResultsRequest';
import type { Search } from './useSearch';
import { summarizeSearchFilters } from './SearchPageFilters';
import { allTime } from '@/lib/search/searchFilters';
import { searchKindOfHit } from './SearchKindBar';
import ErrorBoundary from '../common/ErrorBoundary';
import ExpandedUsersSearchHit from './ExpandedUsersSearchHit';
import ExpandedPostsSearchHit from './ExpandedPostsSearchHit';
import ExpandedCommentsSearchHit from './ExpandedCommentsSearchHit';
import ExpandedTagsSearchHit from './ExpandedTagsSearchHit';
import ExpandedSequencesSearchHit from './ExpandedSequencesSearchHit';
import SearchTextButton from './SearchTextButton';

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
  const kind = searchKindOfHit(hit);
  if (!kind) return null;
  const Component = hitComponents[kind.type];
  const recordSelection = (event: React.MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('button')) return;
    selectHit(kind.type, hit, position);
  };
  return <ErrorBoundary>
    <div
      className="relative block scroll-mt-[calc(var(--header-height)_+_160px)] bg-panel-default data-selected:bg-panel-posts-item-hover [&_a]:hover:opacity-100 [&_mark]:rounded-[2px] [&_mark]:bg-[light-dark(#d8edd3,#3e503a)] [&_mark]:text-inherit"
      data-search-key={hitKey(hit)}
      data-selected={selected || undefined}
      onClickCapture={recordSelection}
      onAuxClickCapture={(event) => event.button === 1 && recordSelection(event)}
    >
      <Component hit={hit} compact={compact} icon={
        <span className={classNames(
          "absolute flex text-[18px] text-grey-500 max-md:left-2 [&>svg]:[font-size:inherit]",
          compact ? "top-2 left-2" : "top-[13px] left-3",
        )} role="img" aria-label={kind.label}><kind.Icon /></span>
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
  const sentinel = useRef<HTMLDivElement>(null);
  const {state, loadMore} = search.results;
  const hits = state.t === 'Idle' ? [] : state.hits;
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
    <div className="max-md:min-w-0 max-md:[grid-area:hits]">
      <ErrorBoundary>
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
        {state.t === 'Loading' && !state.quiet && <div className="p-3 text-center type-body2" role="status">Loading results…</div>}
        {state.t === 'Failed' && <div className="p-3 text-center type-body2" role="status">
          Could not load results. <button type="button" onClick={loadMore}>Try again</button>
        </div>}
        {state.t === 'Loaded' && !hits.length && <div className="p-3 text-center type-body2">
          <div>No results found. Try a broader query or remove a filter.</div>
          {hasDateFilter && <SearchTextButton onClick={() => setFilters({dateRange: allTime})}>Remove timeframe</SearchTextButton>}
          {hasFilters && <SearchTextButton emphasized onClick={clearFilters}>Clear filters</SearchTextButton>}
        </div>}
      </ErrorBoundary>
    </div>
  );
}
