import type { QueryRequest } from "@/lib/search/NativeSearchClient";
import ElasticService from "@/server/search/elastic/ElasticService";
import uniq from "lodash/uniq";

let searchService: ElasticService | null = null;

export const getSearchService = () => {
  searchService ??= new ElasticService();
  return searchService;
};

export async function runSearchRequest(request: QueryRequest, headers: Record<string, string> = {}): Promise<Response> {
  try {
    const results = await Promise.all(request.t === "Unified"
      ? request.queries.map(q => getSearchService().runUnifiedQuery(q))
      : request.queries.map(q => getSearchService().runQuery(q, request.options)));
    for (const result of results) {
      const resultIds = result.hits.map(r=>r._id);
      if (uniq(resultIds).length !== resultIds.length) {
        // eslint-disable-next-line no-console
        console.error(`Search result set contained duplicate entries`);
      }
    }
    return new Response(JSON.stringify(results), { status: 200, headers });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("Search error:", e, JSON.stringify(e, null, 2));
    return new Response(e.message ?? "An error occurred", { status: 400 });
  }
}
