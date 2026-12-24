import type { Client, Index } from "algoliasearch/lite";
import type { MultiResponse, SearchForFacetValues } from "algoliasearch";
import stringify from "json-stringify-deterministic";
import LRU from "lru-cache";
import type { SearchClientOptions, SearchQuery, UnifiedSearchQuery } from "./searchRequestSchemas";
import { cachedPromise } from "../utils/asyncUtils";

type EmptySearchParams = Pick<UnifiedSearchQuery["params"], "query" | "publishedAfter" | "publishedBefore">;

export const isEmptyUnifiedQuery = ({query, publishedAfter, publishedBefore}: EmptySearchParams) =>
  !query?.trim() && publishedAfter === undefined && publishedBefore === undefined;

export const isEmptySearch = (queries: {params: EmptySearchParams}[]) =>
  queries.every(({params}) => isEmptyUnifiedQuery(params));

const getEmptySearch = (body: string, headers: Record<string, string>) =>
  fetch(`/api/search/empty?request=${encodeURIComponent(body)}`, {headers});

const postSearch = (body: string, headers: Record<string, string>) =>
  fetch("/api/search", {
    method: "POST",
    headers: {...headers, "Content-Type": "application/json"},
    body,
  });

// Papering over an incorrect type annotation upstream in a library somewhere. The query is inside of `params`, not outside, but the `Client` interface things it's outside.
type NativeSearchClientSearchQuery = (SearchQuery | UnifiedSearchQuery) & {
  query: string
}

class NativeSearchClient implements Client {
  private headers: Record<string, string> = {};
  private cache = new LRU<string, Promise<string>>();
  private options: SearchClientOptions
  
  constructor(options: SearchClientOptions) {
    this.options = options;
  }

  initIndex(_indexName: string): Index {
    throw new Error("initIndex not supported by NativeSearchClient");
  }

  search<T=unknown>(
    queries: NativeSearchClientSearchQuery[],
    cb: (err: Error|null, res: MultiResponse<T>|null) => void,
  ): void;
  search<T=unknown>(queries: NativeSearchClientSearchQuery[]): Promise<MultiResponse<T>>;
  search<T=unknown>(
    queries: NativeSearchClientSearchQuery[],
    cb?: (err: Error|null, res: MultiResponse<T>|null) => void,
  ): Promise<MultiResponse<T>>|void {
    const body = stringify({
      options: this.options,
      queries
    });
    const sendSearch = "mode" in this.options && isEmptySearch(queries) ? getEmptySearch : postSearch;
    const responseText = cachedPromise(this.cache, body, async () => {
      const response = await sendSearch(body, this.headers);
      if (!response.ok) throw new Error(`Search failed: ${response.status}`);
      return response.text();
    });
    const promise = responseText.then((text): MultiResponse<T> => ({results: JSON.parse(text)}));
    if (cb) {
      promise.then((result) => cb(null, result)).catch((err) => cb(err, null));
    } else {
      return promise;
    }
  }

  searchForFacetValues(
    _queries: [{ indexName: string; params: SearchForFacetValues.Parameters }]
  ): Promise<SearchForFacetValues.Response[]> {
    throw new Error("searchForFacetValues not supported by NativeSearchClient");
  }

  clearCache(): void {
    this.cache.reset();
  }

  setExtraHeader(name: string, value: string): void {
    this.headers[name] = value;
  }

  getExtraHeader(name: string): string {
    return this.headers[name];
  }

  unsetExtraHeader(name: string): void {
    delete this.headers[name];
  }

  addAlgoliaAgent(_agent: string): void {}
}

export default NativeSearchClient;
