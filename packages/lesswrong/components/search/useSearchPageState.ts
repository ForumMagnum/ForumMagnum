import { useEffect, useReducer, useState } from 'react';
import { useNavigate, useSubscribedLocation } from '@/lib/routeUtil';
import { useDebouncedCallback } from '@/components/hooks/useDebouncedCallback';
import { SearchPageState, searchPageStateFromSearch, mergeSearchPageParams } from './searchPageUrl';

// Typing changes the state on every keystroke; Safari throws after 100 replaceState calls in 30 seconds
const urlWriteDelayMs = 300;

interface SyncedState {
  state: SearchPageState;
  /** The URL search the state was last read from or written to: any other is someone else's navigation */
  syncedSearch: string;
}

type Msg =
  | {t: "Edit", update: (previous: SearchPageState) => SearchPageState}
  | {t: "UrlChanged", search: string, state: SearchPageState}
  | {t: "Written", search: string};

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
    state: searchPageStateFromSearch(search, presentation),
    syncedSearch: search,
  }));

  useEffect(() => {
    if (presentation === 'modal' && pathname !== openedPathname) return;
    dispatch({t: "UrlChanged", search, state: searchPageStateFromSearch(search, presentation)});
  }, [search, pathname, openedPathname, presentation]);

  // Closing the modal keeps the last keystrokes in the URL, so reopening it restores them
  const writeUrl = useDebouncedCallback<SearchPageState>((written) => {
    if (window.location.pathname !== openedPathname) return;
    const params = mergeSearchPageParams(window.location.search, written, presentation);
    const search = params ? `?${params}` : "";
    if (search === window.location.search) return;
    dispatch({t: "Written", search});
    navigate(({pathname, hash}) => ({pathname, hash, search: params}), {replace: true, skipRouter: true});
  }, {rateLimitMs: urlWriteDelayMs, callOnLeadingEdge: false, onUnmount: "callIfScheduled", allowExplicitCallAfterUnmount: false});

  useEffect(() => {
    writeUrl(state);
  }, [state, writeUrl]);

  const setState: SetSearchPageState = (update) => dispatch({t: "Edit", update});

  return {state, setState};
}
