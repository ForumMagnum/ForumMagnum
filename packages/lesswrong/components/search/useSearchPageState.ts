import { useEffect, useReducer, useState } from 'react';
import { useNavigate, useSubscribedLocation } from '@/lib/routeUtil';
import { useDebouncedCallback } from '@/components/hooks/useDebouncedCallback';
import { SearchPageState, hasSearchPageParams, isSearchModalOpen, searchPageStateFromSearch, mergeSearchPageParams } from './searchPageUrl';

// Typing changes the state on every keystroke; Safari throws after 100 replaceState calls in 30 seconds
const urlWriteDelayMs = 500;

interface SyncedState {
  state: SearchPageState;
  /** The URL search the state was last read from or written to: any other is someone else's navigation */
  syncedSearch: string;
}

type Msg =
  | {t: "Edit", update: (previous: SearchPageState) => SearchPageState}
  | {t: "UrlChanged", search: string, state: SearchPageState}
  | {t: "Written", search: string};

// Closing the modal takes its search out of the URL; reopening it restores the last one from here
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
      return msg.search === synced.syncedSearch ? synced : {state: msg.state, syncedSearch: msg.search};
    case "Written":
      return {...synced, syncedSearch: msg.search};
  }
}

export type SetSearchPageState = (update: (previous: SearchPageState) => SearchPageState) => void;

export function useSearchPageState(presentation: 'page' | 'modal'): {state: SearchPageState, setState: SetSearchPageState} {
  const navigate = useNavigate();
  const {search, pathname} = useSubscribedLocation(({location}) => ({search: location.search, pathname: location.pathname}));
  const [openedPathname] = useState(pathname);
  const [{state}, dispatch] = useReducer(reduce, null, () => ({
    state: initialState(search, presentation),
    syncedSearch: search,
  }));

  useEffect(() => {
    if (presentation === 'modal' && pathname !== openedPathname) return;
    dispatch({t: "UrlChanged", search, state: searchPageStateFromSearch(search, presentation)});
  }, [search, pathname, openedPathname, presentation]);

  const writeUrl = useDebouncedCallback<SearchPageState>((written) => {
    if (window.location.pathname !== openedPathname) return;
    if (presentation === 'modal' && !isSearchModalOpen(window.location.search)) return;
    const params = mergeSearchPageParams(window.location.search, written, presentation);
    const search = params ? `?${params}` : "";
    if (search === window.location.search) return;
    dispatch({t: "Written", search});
    navigate(({pathname, hash}) => ({pathname, hash, search: params}), {replace: true, skipRouter: true});
  }, {rateLimitMs: urlWriteDelayMs, callOnLeadingEdge: false, onUnmount: "cancelPending", allowExplicitCallAfterUnmount: false});

  useEffect(() => {
    if (presentation === 'modal') lastModalState = state;
    writeUrl(state);
  }, [state, writeUrl, presentation]);

  const setState: SetSearchPageState = (update) => dispatch({t: "Edit", update});

  return {state, setState};
}
