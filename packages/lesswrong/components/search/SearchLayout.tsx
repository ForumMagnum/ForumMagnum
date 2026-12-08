"use client";
import React, { useRef } from 'react';
import classNames from 'classnames';
import ChevronDoubleRightIcon from '@heroicons/react/20/solid/ChevronDoubleRightIcon';
import { usePathname } from 'next/navigation';
import { InstantSearch } from '@/lib/utils/componentsWithChildren';
import { getSearchClient, getSearchIndexName, isSearchEnabled } from '@/lib/search/searchUtil';
import { searchPageStyles } from './searchPageStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { useIsAboveBreakpoint } from '@/components/hooks/useScreenWidth';
import SearchPageResults from './SearchPageResults';
import SearchQueryInput from './SearchQueryInput';
import ForumIcon from '../common/ForumIcon';
import SearchKindBar, { toggleSearchKind } from './SearchKindBar';
import SearchPageFilters from './SearchPageFilters';
import SingleUsersItem from '../form-components/SingleUsersItem';
import type { Search, SearchFilterPanelState } from './useSearch';

export function SearchFilterTab({panel, className}: {panel: SearchFilterPanelState, className?: string}) {
  const classes = useStyles(searchPageStyles);
  return (
    <button type="button" className={classNames(classes.filterTab, className)} aria-label="Filter results"
      aria-expanded={panel.open} aria-controls={panel.id}
      onClick={panel.toggleOpen}>
      <ChevronDoubleRightIcon aria-hidden="true" className={classNames(classes.filterTabIcon, {[classes.filterTabIconOpen]: panel.open})} />
      <span className={classes.filterTabLabel}>filter results</span>
    </button>
  );
}

interface SearchLayoutProps {
  search: Search,
  className?: string,
  autoFocus: boolean,
  compact: boolean,
  /** The results scroll inside the layout (the modal), not with the window (the page) */
  scrollsInside: boolean,
  searchBoxStart?: React.ReactNode,
  searchBoxEnd?: React.ReactNode,
}

/** The filters beside the search box and its results; the page and the modal place it */
export default function SearchLayout({search, className, autoFocus, compact, scrollsInside, searchBoxStart, searchBoxEnd}: SearchLayoutProps) {
  // HACK: workaround for cacheComponents' background use of <Activity> breaking search in a lot of situations after navigation.
  const pathname = usePathname();
  const classes = useStyles(searchPageStyles);
  const isDesktop = useIsAboveBreakpoint('md');
  const rootRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const {state, setState, inputRef} = search;

  if (!isSearchEnabled()) {
    return <div className={classes.root}>
      Search is disabled (ElasticSearch not configured on server)
    </div>;
  }

  const scrollRoot = scrollsInside ? (isDesktop ? layoutRef : rootRef) : null;

  return <div key={pathname} ref={rootRef} className={classNames(classes.root, className, {[classes.filtersClosed]: !search.filterPanel.open})}>
    <InstantSearch indexName={getSearchIndexName("Posts")} searchClient={getSearchClient({emptyStringSearchResults: "empty", mode: "unified"})}>
      <div ref={layoutRef} className={classes.layout}>
        <SearchPageFilters search={search} />
        <div className={classes.results} {...search.navigation}>
          <div className={classes.topBar}>
            <form className={classes.searchBoxRow} role="search" onSubmit={(event) => {
              event.preventDefault();
              // Dismiss the on-screen keyboard; with a real keyboard, blurring would strand focus outside the input
              if (window.matchMedia('(pointer: coarse)').matches) inputRef.current?.blur();
            }}>
              {searchBoxStart}
              <div className={classes.searchInputArea}>
                <ForumIcon icon="Search" className={classes.searchIcon} />
                <SearchQueryInput
                  ref={inputRef}
                  type="search"
                  className={classes.input}
                  aria-label="Search"
                  placeholder="Search"
                  autoComplete="off"
                  autoFocus={autoFocus}
                  value={state.query}
                  onChange={(query) => setState(previous => ({...previous, query}))}
                />
                {!!state.filters.authorIds.length && <div className={classes.authorPills} role="group" aria-label="Selected authors">
                  {state.filters.authorIds.map(userId => <SingleUsersItem variant="search" key={userId} userId={userId} removeItem={search.removeAuthor} />)}
                </div>}
              </div>
              {searchBoxEnd}
            </form>
            <SearchKindBar
              className={classes.kinds}
              enabled={state.kinds}
              onClear={() => setState(previous => ({...previous, kinds: []}))}
              onToggle={(type) => setState(previous => ({...previous, kinds: toggleSearchKind(previous.kinds, type)}))}
            />
            {!isDesktop && <SearchFilterTab panel={search.filterPanel} />}
          </div>
          <SearchPageResults search={search} compact={compact} scrollRoot={scrollRoot} />
        </div>
      </div>
    </InstantSearch>
  </div>;
}
