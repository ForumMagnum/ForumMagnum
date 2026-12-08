import { startTransition, useCallback, useEffect, useEffectEvent, useReducer } from "react";
import stringify from "json-stringify-deterministic";
import { getSearchClient } from "@/lib/search/searchUtil";
import { isAF } from "@/lib/instanceSettings";
import { SearchFilterState, searchFiltersToParams } from "@/lib/search/searchFilters";

const pageSize = 20;
const maxResults = 10000;

export interface SearchBarHit extends SearchDocument {
  objectID: string;
  _index: string;
  _score?: number | null;
}

export interface SearchResultsRequest {
  indexName: string;
  query: string;
  filters: SearchFilterState;
}

/** A relative timeframe counts back from when the search started, so every page has the same cutoff */
interface Search {
  request: SearchResultsRequest;
  startedAt: number;
}

interface Shown {
  search: Search;
  hits: SearchBarHit[];
  nextPage: number;
  total: number | null;
}

type Idle = {t: "Idle"};
type Loading = {t: "Loading"} & Shown;
type Loaded = {t: "Loaded", hasMore: boolean} & Shown;
type Failed = {t: "Failed", reason: string} & Shown;
export type SearchResultsState = Idle | Loading | Loaded | Failed;

type Start = {t: "Start", search: Search};
type LoadMore = {t: "LoadMore"};
type PageLoaded = {t: "PageLoaded", search: Search, page: number, hits: SearchBarHit[], total: number, pages: number};
type PageFailed = {t: "PageFailed", search: Search, page: number, reason: string};
type SearchResultsMsg = Start | LoadMore | PageLoaded | PageFailed;

const hitKey = (hit: SearchBarHit) => `${hit._index}:${hit._id}`;

/** A page fetched after the ranking moved (a vote, an index write) can repeat hits already shown */
function appendNewHits(shown: SearchBarHit[], page: SearchBarHit[]): SearchBarHit[] {
  const keys = new Set(shown.map(hitKey));
  return [...shown, ...page.filter(hit => !keys.has(hitKey(hit)))];
}

/** A response to a superseded search, or to a page already answered, is dropped */
function answersLoading(state: SearchResultsState, msg: PageLoaded | PageFailed): state is Loading {
  return state.t === "Loading" && state.search === msg.search && state.nextPage === msg.page;
}

function reduceSearchResults(state: SearchResultsState, msg: SearchResultsMsg): SearchResultsState {
  switch (msg.t) {
    case "Start":
      return {t: "Loading", search: msg.search, hits: [], nextPage: 0, total: null};
    case "LoadMore":
      if (state.t === "Failed" || (state.t === "Loaded" && state.hasMore)) {
        return {t: "Loading", search: state.search, hits: state.hits, nextPage: state.nextPage, total: state.total};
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
        total: msg.total,
        hasMore: msg.hits.length > 0 && nextPage < msg.pages && nextPage * pageSize < maxResults,
      };
    }
    case "PageFailed":
      if (!answersLoading(state, msg)) return state;
      return {...state, t: "Failed", reason: msg.reason};
  }
}

async function fetchPage(search: Search, page: number): Promise<PageLoaded | PageFailed> {
  const {request: {indexName, query, filters}, startedAt} = search;
  try {
    const {results} = await getSearchClient({mode: "unified"})
      .search<SearchBarHit>([{
        indexName,
        query,
        params: {
          query,
          page,
          hitsPerPage: pageSize,
          highlightPreTag: "<ais-highlight-0000000000>",
          highlightPostTag: "</ais-highlight-0000000000>",
          ...searchFiltersToParams(filters, startedAt, isAF()),
        },
      }]);
    const result = results[0];
    if (!("hits" in result)) {
      return {t: "PageFailed", search, page, reason: "Search returned no results"};
    }
    return {t: "PageLoaded", search, page, hits: result.hits, total: result.nbHits, pages: result.nbPages};
  } catch (error) {
    return {t: "PageFailed", search, page, reason: error instanceof Error ? error.message : String(error)};
  }
}

export interface SearchResults {
  state: SearchResultsState;
  loadMore: () => void;
}

export function useSearchResults(request: SearchResultsRequest): SearchResults {
  const [state, dispatch] = useReducer(reduceSearchResults, {t: "Idle"});
  const requestKey = stringify(request);
  const start = useEffectEvent(() => dispatch({t: "Start", search: {request, startedAt: Date.now()}}));

  useEffect(() => { start(); }, [requestKey]);

  useEffect(() => {
    if (state.t !== "Loading") return;
    void fetchPage(state.search, state.nextPage).then(msg => startTransition(() => dispatch(msg)));
  }, [state]);

  const loadMore = useCallback(() => dispatch({t: "LoadMore"}), []);
  return {state, loadMore};
}
