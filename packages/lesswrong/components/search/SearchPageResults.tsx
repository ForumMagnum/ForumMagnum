import React, { useEffect, useRef } from 'react';
import classNames from 'classnames';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import { SearchIndexCollectionName } from '@/lib/search/searchUtil';
import { SearchBarHit, hitKey } from './useSearchResults';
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

const styles = defineStyles("SearchPageResults", (theme: ThemeType) => ({
  resultsContent: {
    [breakpoints.down('sm')]: {
      gridArea: "hits",
      minWidth: 0,
    },
  },
  resultCount: {
    ...theme.typography.body2,
    fontSize: 14,
    color: theme.palette.text.normal,
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "4px 16px",
    padding: "8px 12px 10px",
    marginBottom: 0,
    fontVariantNumeric: "tabular-nums",
  },
  resultCountCompact: {padding: '4px 8px', marginBottom: 0, gap: '4px 8px'},
  result: {
    position: "relative",
    display: "block",
    backgroundColor: theme.palette.panelBackground.default,
    borderBottom: theme.palette.border.itemSeparatorBottom,
    scrollMarginTop: 'calc(var(--header-height) + 160px)',
    scrollMarginBottom: 16,
    "&:hover, &[data-selected]": {
      backgroundColor: theme.palette.panelBackground.postsItemHover,
    },
    "& a:hover": {opacity: 1},
    "& mark": {
      backgroundColor: theme.palette.border.secondaryHighlight2,
      color: "inherit",
      borderRadius: 2,
    },
  },
  resultIcon: {
    display: "flex",
    position: "absolute",
    top: 13,
    left: 12,
    [breakpoints.down('sm')]: {left: 8},
    fontSize: 18,
    color: theme.palette.grey[500],
    "& > svg": {fontSize: "inherit"},
  },
  resultIconCompact: {left: 8, top: 8},
  status: {
    ...theme.typography.body2,
    padding: 12,
    textAlign: "center",
  },
}));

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
  const classes = useStyles(styles);
  const kind = searchKindOfHit(hit);
  if (!kind) return null;
  const Component = hitComponents[kind.type];
  const recordSelection = (event: React.MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('button')) return;
    selectHit(kind.type, hit, position);
  };
  return <ErrorBoundary>
    <div
      className={classes.result}
      data-search-key={hitKey(hit)}
      data-selected={selected || undefined}
      onClickCapture={recordSelection}
      onAuxClickCapture={(event) => event.button === 1 && recordSelection(event)}
    >
      <Component hit={hit} compact={compact} icon={
        <span className={classNames(classes.resultIcon, {[classes.resultIconCompact]: compact})} role="img" aria-label={kind.label}><kind.Icon /></span>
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
  const classes = useStyles(styles);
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
        {total !== null && <div className={classNames(classes.resultCount, {[classes.resultCountCompact]: compact})} aria-live="polite">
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
          {hasDateFilter && <SearchTextButton onClick={() => setFilters({dateRange: allTime})}>Remove timeframe</SearchTextButton>}
          {hasFilters && <SearchTextButton emphasized onClick={clearFilters}>Clear filters</SearchTextButton>}
        </div>}
      </ErrorBoundary>
    </div>
  );
}
