import { searchPageStateFromSearch } from "@/components/search/searchPageUrl";
import { SearchResultsPageLoaded, searchResultsQuery, searchResultsRequest } from "@/components/search/searchResultsRequest";
import { unifiedQuerySchema } from "@/lib/search/NativeSearchClient";
import { isSearchEnabled } from "@/lib/search/searchUtil";
import { captureException } from "@/lib/sentryWrapper";
import { getSearchService } from "./searchRequest";

/**
 * Runs the search that a /search URL describes, so that its first page of
 * results is in the page's HTML. If this returns null, the browser runs the
 * search itself and shows any error.
 */
export async function loadFirstSearchResultsPage(urlSearch: string, isAF: boolean): Promise<SearchResultsPageLoaded | null> {
  if (!isSearchEnabled()) return null;
  const search = {
    request: searchResultsRequest(searchPageStateFromSearch(urlSearch, "page")),
    startedAt: Date.now(),
  };
  const query = unifiedQuerySchema.safeParse(searchResultsQuery(search, 0, isAF));
  if (!query.success) return null;
  try {
    const {hits, nbPages} = await getSearchService().runUnifiedQuery(query.data);
    return {t: "PageLoaded", search, page: 0, hits: hits.map(hit => ({...hit, _index: hit._index})), pages: nbPages};
  } catch (error) {
    captureException(error);
    return null;
  }
}
