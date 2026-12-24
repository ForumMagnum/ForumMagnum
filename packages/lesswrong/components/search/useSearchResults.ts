import { startTransition, useCallback, useEffect, useEffectEvent, useReducer } from "react";
import stringify from "json-stringify-deterministic";
import { getSearchClient } from "@/lib/search/searchUtil";
import { useForumType } from "@/components/hooks/useForumType";
import { SearchBarHit, SearchResultsPageLoaded, SearchResultsRequest, StartedSearch, searchResultsPageSize, searchResultsQuery } from "./searchResultsRequest";

const maxResults = 10000;

interface Shown {
  search: StartedSearch;
  hits: SearchBarHit[];
  nextPage: number;
}

type Idle = {t: "Idle"};
type Loading = {t: "Loading", quiet: boolean} & Shown;
type Loaded = {t: "Loaded", hasMore: boolean} & Shown;
type Failed = {t: "Failed", reason: string} & Shown;
export type SearchResultsState = Idle | Loading | Loaded | Failed;

type Start = {t: "Start", search: StartedSearch};
type LoadMore = {t: "LoadMore"};
type PageFailed = {t: "PageFailed", search: StartedSearch, page: number, reason: string};
type SearchResultsMsg = Start | LoadMore | SearchResultsPageLoaded | PageFailed;

export const hitKey = (hit: SearchBarHit) => `${hit._index}:${hit._id}`;

function appendNewHits(shown: SearchBarHit[], page: SearchBarHit[]): SearchBarHit[] {
  const keys = new Set(shown.map(hitKey));
  return [...shown, ...page.filter(hit => !keys.has(hitKey(hit)))];
}

function answersLoading(state: SearchResultsState, msg: SearchResultsPageLoaded | PageFailed): state is Loading {
  return state.t === "Loading" && state.search === msg.search && state.nextPage === msg.page;
}

function isSameRequest(a: StartedSearch, b: StartedSearch): boolean {
  return stringify(a.request) === stringify(b.request);
}

function reduceSearchResults(state: SearchResultsState, msg: SearchResultsMsg): SearchResultsState {
  switch (msg.t) {
    case "Start":
      if ((state.t === "Loading" || state.t === "Loaded") && isSameRequest(state.search, msg.search)) return state;
      return {t: "Loading", quiet: state.t === "Idle" && !msg.search.request.query, search: msg.search, hits: [], nextPage: 0};
    case "LoadMore":
      if (state.t === "Failed" || (state.t === "Loaded" && state.hasMore)) {
        return {t: "Loading", quiet: false, search: state.search, hits: state.hits, nextPage: state.nextPage};
      }
      return state;
    case "PageLoaded": {
      if (!answersLoading(state, msg)) return state;
      const nextPage = msg.page + 1;
      return {
        t: "Loaded",
        search: state.search,
        hits: appendNewHits(state.hits, msg.hits),
        nextPage,
        hasMore: nextPage < msg.pages && nextPage * searchResultsPageSize < maxResults,
      };
    }
    case "PageFailed":
      if (!answersLoading(state, msg)) return state;
      return {...state, t: "Failed", reason: msg.reason};
  }
}

function initialSearchResults(firstPage: SearchResultsPageLoaded | null): SearchResultsState {
  if (!firstPage) return {t: "Idle"};
  return reduceSearchResults({t: "Loading", quiet: false, search: firstPage.search, hits: [], nextPage: firstPage.page}, firstPage);
}

async function fetchPage(search: StartedSearch, page: number, isAF: boolean): Promise<SearchResultsPageLoaded | PageFailed> {
  try {
    const {results} = await getSearchClient({mode: "unified"})
      .search<SearchBarHit>([{...searchResultsQuery(search, page, isAF), query: search.request.query}]);
    const result = results[0];
    if (!("hits" in result)) {
      return {t: "PageFailed", search, page, reason: "Search returned no results"};
    }
    return {t: "PageLoaded", search, page, hits: result.hits, pages: result.nbPages};
  } catch (error) {
    return {t: "PageFailed", search, page, reason: error instanceof Error ? error.message : String(error)};
  }
}

export interface SearchResults {
  state: SearchResultsState;
  loadMore: () => void;
}

export function useSearchResults(request: SearchResultsRequest, firstPage: SearchResultsPageLoaded | null): SearchResults {
  const [state, dispatch] = useReducer(reduceSearchResults, firstPage, initialSearchResults);
  const {isAF} = useForumType();
  const requestKey = stringify(request);
  const start = useEffectEvent(() => dispatch({t: "Start", search: {request, startedAt: Date.now()}}));

  useEffect(() => { start(); }, [requestKey]);

  useEffect(() => {
    if (state.t !== "Loading") return;
    void fetchPage(state.search, state.nextPage, isAF).then(msg => startTransition(() => dispatch(msg)));
  }, [state, isAF]);

  const loadMore = useCallback(() => dispatch({t: "LoadMore"}), []);
  return {state, loadMore};
}
