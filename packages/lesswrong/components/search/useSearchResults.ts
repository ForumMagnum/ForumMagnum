import { startTransition, useCallback, useEffect, useEffectEvent, useReducer } from "react";
import stringify from "json-stringify-deterministic";
import { getSearchClient } from "@/lib/search/searchUtil";
import { useForumType } from "@/components/hooks/useForumType";
import { SearchFilterState, searchFiltersToParams } from "@/lib/search/searchFilters";
import { searchHighlightTags } from "./SearchHighlight";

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

interface Search {
  request: SearchResultsRequest;
  startedAt: number;
}

interface Shown {
  search: Search;
  hits: SearchBarHit[];
  nextPage: number;
}

type Idle = {t: "Idle"};
/** quiet: the search the page opens with on an empty field, shown without "Loading results…". */
type Loading = {t: "Loading", quiet: boolean} & Shown;
type Loaded = {t: "Loaded", hasMore: boolean} & Shown;
type Failed = {t: "Failed", reason: string} & Shown;
export type SearchResultsState = Idle | Loading | Loaded | Failed;

type Start = {t: "Start", search: Search};
type LoadMore = {t: "LoadMore"};
type PageLoaded = {t: "PageLoaded", search: Search, page: number, hits: SearchBarHit[], pages: number};
type PageFailed = {t: "PageFailed", search: Search, page: number, reason: string};
type SearchResultsMsg = Start | LoadMore | PageLoaded | PageFailed;

export const hitKey = (hit: SearchBarHit) => `${hit._index}:${hit._id}`;

function appendNewHits(shown: SearchBarHit[], page: SearchBarHit[]): SearchBarHit[] {
  const keys = new Set(shown.map(hitKey));
  return [...shown, ...page.filter(hit => !keys.has(hitKey(hit)))];
}

function answersLoading(state: SearchResultsState, msg: PageLoaded | PageFailed): state is Loading {
  return state.t === "Loading" && state.search === msg.search && state.nextPage === msg.page;
}

function isSameRequest(a: Search, b: Search): boolean {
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
        hasMore: nextPage < msg.pages && nextPage * pageSize < maxResults,
      };
    }
    case "PageFailed":
      if (!answersLoading(state, msg)) return state;
      return {...state, t: "Failed", reason: msg.reason};
  }
}

async function fetchPage(search: Search, page: number, isAF: boolean): Promise<PageLoaded | PageFailed> {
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
          ...searchHighlightTags,
          ...searchFiltersToParams(filters, startedAt, isAF),
        },
      }]);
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

export function useSearchResults(request: SearchResultsRequest): SearchResults {
  const [state, dispatch] = useReducer(reduceSearchResults, {t: "Idle"});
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
