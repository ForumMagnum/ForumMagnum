import { searchPageStateFromSearch } from "@/components/search/searchPageUrl";
import { SearchResultsPageLoaded, searchResultsQuery, searchResultsRequest } from "@/components/search/searchResultsRequest";
import { unifiedQuerySchema } from "@/lib/search/searchRequestSchemas";
import { isSearchEnabled } from "@/lib/search/searchUtil";
import { captureException } from "@/lib/sentryWrapper";
import { getSearchService } from "./searchRequest";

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
    return {t: "PageLoaded", search, page: 0, hits, pages: nbPages};
  } catch (error) {
    captureException(error);
    return null;
  }
}
