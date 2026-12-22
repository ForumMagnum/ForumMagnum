import { useEffect, useReducer, useState } from 'react';
import { useNavigate, useSubscribedLocation } from '@/lib/routeUtil';
import { useDebouncedCallback } from '@/components/hooks/useDebouncedCallback';
import { SearchPageState, hasSearchPageParams, searchPageParamsKey, searchPageStateFromSearch, mergeSearchPageParams, withSearchModalOpen } from './searchPageUrl';

const urlWriteDelayMs = 500;

interface SyncedState {
  state: SearchPageState;
  syncedParams: string;
}

type Msg =
  | {t: "Edit", update: (previous: SearchPageState) => SearchPageState}
  | {t: "UrlChanged", params: string, state: SearchPageState}
  | {t: "Written", params: string};

let lastModalState: SearchPageState | null = null;

function initialState(search: string, presentation: 'page' | 'modal'): SearchPageState {
  return presentation === 'modal' && lastModalState && !hasSearchPageParams(search, presentation)
    ? lastModalState
    : searchPageStateFromSearch(search, presentation);
}

function reduce(synced: SyncedState, msg: Msg): SyncedState {
  switch (msg.t) {
    case "Edit":
      return {...synced, state: msg.update(synced.state)};
    case "UrlChanged":
      return msg.params === synced.syncedParams ? synced : {state: msg.state, syncedParams: msg.params};
    case "Written":
      return {...synced, syncedParams: msg.params};
  }
}

export type SetSearchPageState = (update: (previous: SearchPageState) => SearchPageState) => void;

export function useSearchPageState(presentation: 'page' | 'modal'): {state: SearchPageState, setState: SetSearchPageState} {
  const navigate = useNavigate();
  const {search, pathname} = useSubscribedLocation(({location}) => ({search: location.search, pathname: location.pathname}));
  const [openedPathname] = useState(pathname);
  const [{state}, dispatch] = useReducer(reduce, null, () => {
    const openedSearch = presentation === 'modal' ? window.location.search : search;
    return {
      state: initialState(openedSearch, presentation),
      syncedParams: searchPageParamsKey(openedSearch, presentation),
    };
  });

  useEffect(() => {
    if (presentation === 'modal' && pathname !== openedPathname) return;
    const params = searchPageParamsKey(search, presentation);
    if (presentation === 'modal' && params !== searchPageParamsKey(window.location.search, presentation)) return;
    dispatch({t: "UrlChanged", params, state: searchPageStateFromSearch(search, presentation)});
  }, [search, pathname, openedPathname, presentation]);

  const writeUrl = useDebouncedCallback<SearchPageState>((written) => {
    if (pathname !== openedPathname) return;
    const merged = mergeSearchPageParams(window.location.search, written, presentation);
    const params = presentation === 'modal' ? withSearchModalOpen(merged, true) : merged;
    const search = params ? `?${params}` : "";
    if (search === window.location.search) return;
    dispatch({t: "Written", params: searchPageParamsKey(search, presentation)});
    navigate(({pathname, hash}) => ({pathname, hash, search: params}), {replace: true, skipRouter: true});
  }, {rateLimitMs: urlWriteDelayMs, callOnLeadingEdge: false, onUnmount: "cancelPending", allowExplicitCallAfterUnmount: false});

  useEffect(() => {
    if (presentation === 'modal') lastModalState = state;
    writeUrl(state);
  }, [state, writeUrl, presentation]);

  const setState: SetSearchPageState = (update) => dispatch({t: "Edit", update});

  return {state, setState};
}
