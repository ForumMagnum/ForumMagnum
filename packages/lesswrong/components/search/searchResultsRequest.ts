import type { UnifiedSearchQuery } from "@/lib/search/NativeSearchClient";
import { SearchFilterState, karmaFilterApplies, searchFiltersToParams } from "@/lib/search/searchFilters";
import { getSearchIndexName, searchIndexedCollectionNames } from "@/lib/search/searchUtil";
import { searchHighlightTags } from "./SearchHighlight";
import type { SearchPageState } from "./searchPageUrl";

export const searchResultsPageSize = 20;

export interface SearchBarHit extends SearchDocument {
  _index: string;
  _score?: number | null;
}

export interface SearchResultsRequest {
  indexName: string;
  query: string;
  filters: SearchFilterState;
}

export interface StartedSearch {
  request: SearchResultsRequest;
  startedAt: number;
}

export interface SearchResultsPageLoaded {
  t: "PageLoaded";
  search: StartedSearch;
  page: number;
  hits: SearchBarHit[];
  pages: number;
}

export function searchResultsRequest({kinds, query, filters}: SearchPageState): SearchResultsRequest {
  return {
    indexName: searchIndexedCollectionNames
      .filter(type => !kinds.length || kinds.includes(type))
      .map(getSearchIndexName)
      .join(","),
    query,
    // The filter panel hides the karma filter for these kinds, so it shouldn't silently empty the results.
    filters: karmaFilterApplies(kinds) ? filters : {...filters, minKarma: undefined},
  };
}

export function searchResultsQuery({request, startedAt}: StartedSearch, page: number, isAF: boolean): UnifiedSearchQuery {
  const {indexName, query, filters} = request;
  return {
    indexName,
    params: {
      query,
      page,
      hitsPerPage: searchResultsPageSize,
      ...searchHighlightTags,
      ...searchFiltersToParams(filters, startedAt, isAF),
    },
  };
}
