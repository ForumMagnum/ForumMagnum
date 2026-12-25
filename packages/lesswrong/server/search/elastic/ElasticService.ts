import type { SearchRequest } from "@elastic/elasticsearch/lib/api/types";
import ElasticClient, { ElasticDocument, ElasticSearchHit, HitsOnlySearchResponse } from "./ElasticClient";
import type { SearchResult, SearchResultHit } from "./SearchResult";
import { algoliaIndexPrefix } from '@/lib/instanceSettings';
import { indexNameToConfig, indexToCollectionName } from "./ElasticConfig";
import {
  IncludeNegativeKarma,
  QueryFilter,
  QueryFilterOperator,
  getSearchOriginDate,
} from "./ElasticQuery";
import moment from "moment";
import uniq from "lodash/uniq";
import LRU from "lru-cache";
import { unstable_cache } from "next/cache";
import stringify from "json-stringify-deterministic";
import { isEmptyUnifiedQuery, type SearchOptions, type SearchQuery, type UnifiedSearchQuery } from "@/lib/search/NativeSearchClient";
import { cachedPromise, revalidatingPromise, RevalidatingEntry, RevalidationTimes } from "@/lib/utils/asyncUtils";
import { backgroundTask } from "@/server/utils/backgroundTask";
import { compileSearchQuery, personSearchApplies, wantsUpcomingEvents } from "./ElasticAdditiveRanking";
import { compilePersonLookup, PersonCandidate, PersonSearch, resolvePersonSearch } from "./ElasticPersonSearch";
import { readSearch } from "./ElasticSearchReading";
import type { SearchExclusions, SearchFilterParams } from "@/lib/search/searchFilters";

type SanitizedIndexName = {
  index: string,
  sorting?: string,
}

interface UnifiedQueryOptions {
  offset?: number;
  includeNegativeKarma?: IncludeNegativeKarma;
  exclusions?: SearchExclusions;
}

type NamedHighlight = {
  value?: string,
  matchLevel: "full" | "none",
}

const extractNamedHighlight = (
  highlight: ElasticSearchHit["highlight"],
  name: string,
): NamedHighlight => {
  const value = highlight?.[name]?.[0] ?? highlight?.[name + ".exact"]?.[0];
  return {
    value,
    matchLevel: value ? "full" : "none",
  };
}

const cachedRankingDepth = 1000;
const emptySearchRankingTimes: RevalidationTimes = {refreshAfterMs: 10 * 60 * 1000, maxAgeMs: 60 * 60 * 1000};
const sharedEmptySearchRankingRevalidateSeconds = 60 * 60;
const emptySearchRankingShapeVersion = "1";

interface EmptySearchRanking {
  total: HitsOnlySearchResponse["hits"]["total"];
  keys: string[];
}

const emptySearchRankings = new LRU<string, RevalidatingEntry<EmptySearchRanking>>({max: 100});
const personLookupCache = new LRU<string, Promise<PersonSearch | undefined>>({maxAge: 60 * 1000, max: 1000});

const hitIndexName = (hit: ElasticSearchHit) => hit._index.split("_")[0];
const hitKey = (hit: ElasticSearchHit) => `${hitIndexName(hit)}:${hit._id}`;
function sharesEmptySearchRanking(filters: SearchFilterParams): boolean {
  const {tagIds, authorIds, events, af, ...otherFilters} = filters;
  return !tagIds?.length && !authorIds?.length && !wantsUpcomingEvents("", filters) && Object.values(otherFilters).every(value => value === undefined);
}
const stripIndexPrefix = (indexName: string) => algoliaIndexPrefix ? indexName.replace(new RegExp(algoliaIndexPrefix, "g"), "") : indexName;

class ElasticService {
  constructor(
    private client = new ElasticClient(),
  ) {}

  async runQuery({indexName, params}: SearchQuery, options: SearchOptions): Promise<SearchResult> {
    if (stripIndexPrefix(indexName).includes(",")) {
      const {query, hitsPerPage, page} = params;
      return this.runUnifiedQuery({indexName, params: {query, hitsPerPage, page}});
    }
    const start = Date.now();

    const {index, sorting} = this.sanitizeIndexName(indexName);
    const search = params.query ?? "";
    const hitsPerPage = params.hitsPerPage ?? 10;
    const page = params.page ?? 0;
    const skipSearch = search==="" && options.emptyStringSearchResults==="empty";
    const result = skipSearch
      ? {hits: {
          total: 0,
          hits: [],
        }}
      : await this.client.search({
        index,
        sorting,
        search,
        offset: page * hitsPerPage,
        limit: hitsPerPage,
        preTag: params.highlightPreTag,
        postTag: params.highlightPostTag,
        filters: this.parseFilters(params.facetFilters, params.numericFilters, params.existsFilters),
        coordinates: this.parseLatLng(params.aroundLatLng),
      });
    return this.toSearchResult(indexName, params, result, start);
  }

  async runUnifiedQuery({indexName, params}: UnifiedSearchQuery, options: UnifiedQueryOptions = {}): Promise<SearchResult> {
    if (options.offset !== undefined && params.page !== undefined) {
      throw new Error("Give either a page or an offset, not both");
    }
    const start = Date.now();
    const {query = "", hitsPerPage = 10, page = 0, highlightPreTag, highlightPostTag, ...filters} = params;
    const collectionNames = uniq(stripIndexPrefix(indexName).split(",").map(indexToCollectionName));
    const reading = readSearch(query);
    const person = personSearchApplies(reading, collectionNames)
      ? await cachedPromise(personLookupCache, reading.search, () => this.lookupPerson(reading.search))
      : undefined;
    const request = compileSearchQuery({
      collectionNames, reading, filters, person,
      offset: options.offset ?? (page * hitsPerPage),
      limit: hitsPerPage,
      preTag: highlightPreTag,
      postTag: highlightPostTag,
      includeNegativeKarma: options.includeNegativeKarma,
      exclusions: options.exclusions,
    });
    const canUseCachedRanking = isEmptyUnifiedQuery(params) && !options.exclusions && options.includeNegativeKarma === undefined;
    const result = canUseCachedRanking
      ? await this.searchWithCachedRanking(collectionNames, filters, request)
      : await this.client.completeSearch<ElasticDocument>(request);
    return this.toSearchResult(indexName, params, result, start);
  }

  private async lookupPerson(search: string): Promise<PersonSearch | undefined> {
    const lookup = compilePersonLookup(search);
    if (!lookup) return undefined;
    const candidates = await this.client.completeSearch<PersonCandidate>(lookup);
    return resolvePersonSearch(search, candidates.hits.hits.flatMap(hit => hit._source ? [hit._source] : []));
  }

  private async fetchEmptySearchRanking(request: SearchRequest): Promise<EmptySearchRanking> {
    const response = await this.client.completeSearch<ElasticDocument>({...request, from: 0, size: cachedRankingDepth, _source: false, highlight: undefined});
    return {total: response.hits.total, keys: response.hits.hits.map(hitKey)};
  }

  private cachedEmptySearchRanking(collectionNames: string[], filters: SearchFilterParams, request: SearchRequest): Promise<EmptySearchRanking> {
    const key = stringify({collectionNames: [...collectionNames].sort(), filters});
    const rank = () => this.fetchEmptySearchRanking(request);
    if (sharesEmptySearchRanking(filters)) {
      const sharedRank = unstable_cache(rank, ["emptySearchRanking", emptySearchRankingShapeVersion, key], {revalidate: sharedEmptySearchRankingRevalidateSeconds});
      return sharedRank();
    }
    return revalidatingPromise(emptySearchRankings, key, rank, emptySearchRankingTimes, backgroundTask);
  }

  private async searchWithCachedRanking(collectionNames: string[], filters: SearchFilterParams, request: SearchRequest): Promise<HitsOnlySearchResponse> {
    const {from = 0, size = 10} = request;
    const {total, keys} = await this.cachedEmptySearchRanking(collectionNames, filters, request);
    if (from + size > keys.length && keys.length === cachedRankingDepth) {
      return this.client.completeSearch<ElasticDocument>(request);
    }
    const page = keys.slice(from, from + size);
    if (!page.length) return {hits: {total, hits: []}};
    const fresh = await this.client.completeSearch<ElasticDocument>({
      ...request,
      from: 0,
      size: page.length,
      query: {bool: {should: [], filter: [{ids: {values: page.map(key => key.slice(key.indexOf(":") + 1))}}], must: request.query ? [request.query] : []}},
    });
    const hitsByKey = new Map(fresh.hits.hits.map(hit => [hitKey(hit), hit]));
    return {hits: {total, hits: page.flatMap(key => hitsByKey.get(key) ?? [])}};
  }

  private toSearchResult(
    indexName: string,
    params: SearchQuery["params"] | UnifiedSearchQuery["params"],
    result: HitsOnlySearchResponse,
    start: number,
  ): SearchResult {
    const hitsPerPage = params.hitsPerPage ?? 10;
    const page = params.page ?? 0;
    const nbHits = typeof result.hits.total === "number"
      ? result.hits.total
      : result.hits.total?.value ?? 0;

    const end = Date.now();
    const timeMS = end - start;

    const pastDay = moment().subtract(24, "hours").valueOf();
    const pastWeek = moment().subtract(7, "days").valueOf();
    const pastMonth = moment().subtract(1, "months").valueOf();
    const pastYear = moment().subtract(1, "years").valueOf();

    return {
      hits: this.getHits(result.hits.hits),
      nbHits,
      page,
      nbPages: Math.ceil(nbHits / hitsPerPage),
      hitsPerPage,
      exhaustiveNbHits: true,
      exhaustiveType: true,
      exhaustive: {
        nbHits: true,
        typo: true,
      },
      query: params.query ?? "",
      params: this.urlEncode(params),
      index: indexName,
      processingTimeMS: timeMS,
      processingTimingsMS: {
        request: {
          roundTrip: timeMS,
        },
      },
      serverTimeMS: timeMS,
      /**
       * `facets` and `facets_stats` are needed to tell the frontend it should enable
       * controls for choosing facets (most notably, publicDateMs). For now we're just
       * passing in dummy values, but maybe we should calculate the actual amount?
       * It's probably not worth the performance hit though...
       */
      facets: {
        publicDateMs: {
          [pastDay]: 1,
          [pastWeek]: 1,
          [pastMonth]: 1,
          [pastYear]: 1,
        },
      },
      facets_stats: {
        publicDateMs: {
          min: getSearchOriginDate().getTime(),
          max: new Date().getTime(),
        },
      },
    };
  }

  parseFilters(
    facetFilters?: string[][],
    numericFilters?: string[],
    existsFilters?: string[],
  ): QueryFilter[] {
    const result: QueryFilter[] = [];

    for (const group of facetFilters ?? []) {
      for (const facet of group) {
        let [field, value] = facet.split(":");
        if (!field || !value) {
          throw new Error("Invalid facet: " + facet);
        }
        let negated = false;
        if (value[0] === "-") {
          negated = true;
          value = value.slice(1);
        }
        result.push({
          type: "facet",
          field,
          value: this.parseFacetValue(value),
          negated,
        });
      }
    }

    for (const numeric of numericFilters ?? []) {
      let op: QueryFilterOperator = "lt";
      let opIndex = numeric.indexOf("<");
      let opLength = 1;
      if (opIndex < 0) {
        op = "gt";
        opIndex = numeric.indexOf(">");
        if (opIndex < 0) {
          op = "eq";
          opIndex = numeric.indexOf("=");
          if (opIndex < 0) {
            throw new Error("Invalid numeric: " + numeric);
          }
        }
      }
      if (op !== "eq" && numeric[opIndex + 1] === "=") {
        op = (op + "e") as QueryFilterOperator;
        opLength = 2;
      }
      const field = numeric.slice(0, opIndex);
      const value = numeric.slice(opIndex + opLength);
      if (!field || !value) {
        throw new Error("Invalid numeric: " + numeric);
      }
      result.push({
        type: "numeric",
        field,
        value: this.parseNumericValue(value),
        op,
      });
    }

    for (const filter of existsFilters ?? []) {
      result.push({
        type: "exists",
        field: filter,
      });
    }

    return result;
  }

  private parseFacetValue(value: string): boolean | string | null {
    switch (value) {
    case "true":
      return true;
    case "false":
      return false;
    case "null":
        return null;
    default:
      return value;
    }
  }

  private parseNumericValue(value: string): number {
    const parsed = parseInt(value);
    if (!Number.isSafeInteger(parsed)) {
      throw new Error("Invalid numeric value: " + value);
    }
    return parsed;
  }

  /**
   * We want coordinates in the format [lng, lat], not [lat, lng]
   * They're passed in as a string like "75, -0.5"
   */
  private parseLatLng(value?: string): number[] | undefined {
    if (!value) {
      return undefined;
    }
    const coordinates = value.split(", ").map((n) => parseFloat(n));
    if (coordinates.length !== 2) {
      return undefined;
    }
    for (const coordinate of coordinates) {
      if (typeof coordinate !== "number" || !Number.isFinite(coordinate)) {
        return undefined;
      }
    }
    return [coordinates[1], coordinates[0]];
  }

  private urlEncode(params: Record<string, unknown>): string {
    const data = Object.keys(params).map((key) => `${key}=${params[key]}`);
    return encodeURIComponent(data.join("&"));
  }

  private sanitizeIndexName(indexName: string): SanitizedIndexName {
    const tokens = stripIndexPrefix(indexName).split("_");
    if (tokens[0].includes(",")) {
      throw new Error("Searching several indexes needs mode: 'unified'");
    }
    const sorting = tokens.length > 1 ? tokens.slice(1).join("_") : undefined;
    return {
      index: tokens[0],
      sorting,
    };
  }

  private getHits(hits: ElasticSearchHit[]): SearchResultHit[] {
    return hits.map((hit) => {
      const {_id, _source, _score, highlight} = hit;
      const hitIndex = hitIndexName(hit);
      const config = indexNameToConfig(hitIndex);
      return {
        ..._source,
        _id,
        _index: hitIndex,
        _score,
        _snippetResult: {
          [config.snippet]: extractNamedHighlight(highlight, config.snippet),
        },
        ...(config.highlight && {
          _highlightResult: Object.fromEntries(config.highlight.map(name => [
            name, extractNamedHighlight(highlight, name),
          ])),
        }),
      };
    });
  }
}

export default ElasticService;
