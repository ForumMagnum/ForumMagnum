import { type RefObject, useCallback, useEffect, useId, useRef, useState } from 'react';
import { SearchIndexCollectionName, getSearchIndexName } from '@/lib/search/searchUtil';
import { defaultSearchFilters, SearchFilterState } from '@/lib/search/searchFilters';
import { SetSearchPageState, useSearchPageState } from './useSearchPageState';
import { useDebouncedCallback } from '@/components/hooks/useDebouncedCallback';
import { useSearchAnalytics, useCaptureSearchResultSelected } from './useSearchAnalytics';
import { SearchPageNavigation, useSearchPageNavigation } from './useSearchPageNavigation';
import { SearchResults, hitKey, useSearchResults } from './useSearchResults';
import { SearchBarHit, SearchResultsPageLoaded, searchResultsRequest } from './searchResultsRequest';
import { SearchPageState, searchPageStateToQuery } from './searchPageUrl';
import { searchKindOfHit } from './SearchKindBar';

const queryDebounceMs = 150;

export interface SearchFilterPanelState {
  id: string;
  open: boolean;
  toggleOpen: () => void;
}

export interface Search {
  state: SearchPageState;
  setState: SetSearchPageState;
  setFilters: (patch: Partial<SearchFilterState>) => void;
  clearFilters: () => void;
  removeAuthor: (userId: string) => void;
  removeTag: (tagId: string) => void;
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
  return {id, open, toggleOpen: () => setOpen(!open)};
}

export function useSearch(presentation: 'page' | 'modal', firstResultsPage: SearchResultsPageLoaded | null): Search {
  const captureSearch = useSearchAnalytics();
  const captureResultSelected = useCaptureSearchResultSelected();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const {state, setState} = useSearchPageState(presentation);
  const filterPanel = useFilterPanel();
  const {minKarma} = state.filters;
  const [debouncedText, setDebouncedText] = useState({query: state.query, minKarma});
  const debouncedQuery = debouncedText.query;

  const debounceText = useDebouncedCallback<{query: string, minKarma: number | undefined}>(setDebouncedText, {
    rateLimitMs: queryDebounceMs, callOnLeadingEdge: false, onUnmount: "cancelPending", allowExplicitCallAfterUnmount: false,
  });

  useEffect(() => {
    debounceText({query: state.query, minKarma});
  }, [state.query, minKarma, debounceText]);

  const request = searchResultsRequest({...state, query: debouncedQuery, filters: {...state.filters, minKarma: debouncedText.minKarma}});
  const results = useSearchResults(request, firstResultsPage);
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
    removeTag: (tagId: string) => {
      setFilters({tagIds: state.filters.tagIds.filter(id => id !== tagId)});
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
