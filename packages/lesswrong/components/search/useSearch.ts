import { type RefObject, useCallback, useEffect, useId, useRef, useState } from 'react';
import { SearchIndexCollectionName, getSearchIndexName } from '@/lib/search/searchUtil';
import { defaultSearchFilters, SearchFilterState } from '@/lib/search/searchFilters';
import { SetSearchPageState, useSearchPageState } from './useSearchPageState';
import { useDebouncedCallback } from '@/components/hooks/useDebouncedCallback';
import { useSearchAnalytics, useCaptureSearchResultSelected } from './useSearchAnalytics';
import { SearchPageNavigation, useSearchPageNavigation } from './useSearchPageNavigation';
import { SearchBarHit, SearchResults, hitKey, useSearchResults } from './useSearchResults';
import { SearchPageState, searchPageStateToQuery } from './searchPageUrl';
import { searchKindOfHit, searchKinds } from './SearchKindBar';
import { SearchFilterPanel, searchFilterPanels } from './SearchPageFilters';

const queryDebounceMs = 150;

function indexNameForKinds(kinds: SearchIndexCollectionName[]): string {
  return searchKinds
    .filter(({type}) => !kinds.length || kinds.includes(type))
    .map(({type}) => getSearchIndexName(type))
    .join(",");
}

export interface SearchFilterPanelState {
  id: string;
  open: boolean;
  expanded: SearchFilterPanel[];
  toggleOpen: () => void;
  toggle: (key: SearchFilterPanel) => void;
}

export interface Search {
  state: SearchPageState;
  setState: SetSearchPageState;
  setFilters: (patch: Partial<SearchFilterState>) => void;
  clearFilters: () => void;
  removeAuthor: (userId: string) => void;
  results: SearchResults;
  selectHit: (type: SearchIndexCollectionName, hit: SearchBarHit, position: number) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  resultsRef: RefObject<HTMLDivElement | null>;
  navigation: SearchPageNavigation;
  filterPanel: SearchFilterPanelState;
}

function useFilterPanel(): SearchFilterPanelState {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<SearchFilterPanel[]>([...searchFilterPanels]);
  return {
    id,
    open,
    expanded,
    toggleOpen: () => {
      if (!open) setExpanded([...searchFilterPanels]);
      setOpen(!open);
    },
    toggle: (key: SearchFilterPanel) => setExpanded(previous => previous.includes(key)
      ? previous.filter(item => item !== key)
      : [...previous, key]),
  };
}

export function useSearch(presentation: 'page' | 'modal'): Search {
  const captureSearch = useSearchAnalytics();
  const captureResultSelected = useCaptureSearchResultSelected();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const {state, setState} = useSearchPageState(presentation);
  const filterPanel = useFilterPanel();
  const [debouncedQuery, setDebouncedQuery] = useState(state.query);

  const debounceQuery = useDebouncedCallback<string>(setDebouncedQuery, {
    rateLimitMs: queryDebounceMs, callOnLeadingEdge: false, onUnmount: "cancelPending", allowExplicitCallAfterUnmount: false,
  });

  useEffect(() => {
    debounceQuery(state.query);
  }, [state.query, debounceQuery]);

  const request = {
    indexName: indexNameForKinds(state.kinds),
    query: debouncedQuery,
    filters: state.filters,
  };
  const results = useSearchResults(request);
  const searchKey = JSON.stringify(request);
  const analyticsContext = presentation === 'modal' ? "searchBar" : "searchPage";
  const shownHits = results.state.t === 'Idle' ? [] : results.state.hits;
  const navigation = useSearchPageNavigation({
    inputRef, resultsRef, searchKey, loadMore: results.loadMore, query: debouncedQuery, enterOpensResult: presentation === 'modal',
    hitKeys: shownHits.filter(hit => searchKindOfHit(hit)).map(hitKey),
  });

  const selectHit = useCallback((type: SearchIndexCollectionName, hit: SearchBarHit, position: number) => {
    captureResultSelected({
      query: state.query,
      resultId: hit._id,
      resultType: type,
      position,
      indexName: getSearchIndexName(type),
      context: analyticsContext,
    });
  }, [captureResultSelected, state.query, analyticsContext]);

  useEffect(() => {
    if (state.query) {
      captureSearch(analyticsContext, {...searchPageStateToQuery(state), query: state.query});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  const setFilters = (patch: Partial<SearchFilterState>) => {
    setState(previous => ({...previous, filters: {...previous.filters, ...patch}}));
  };

  return {
    state,
    setState,
    setFilters,
    clearFilters: () => setState(previous => ({...previous, kinds: [], filters: defaultSearchFilters})),
    removeAuthor: (userId: string) => {
      setFilters({authorIds: state.filters.authorIds.filter(id => id !== userId)});
      inputRef.current?.focus();
    },
    results,
    selectHit,
    inputRef,
    resultsRef,
    navigation,
    filterPanel,
  };
}
