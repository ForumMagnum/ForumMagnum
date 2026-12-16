import { Client } from "@elastic/elasticsearch";
import type {
  SearchHit,
  SearchRequest,
  SearchResponse,
  SearchTotalHits,
} from "@elastic/elasticsearch/lib/api/types";
import ElasticQuery, { QueryData } from "./ElasticQuery";
import { isElasticEnabled } from "../../../lib/instanceSettings";
import { measureBackend } from "@/server/perfMetrics";

export type ElasticDocument = Exclude<SearchDocument, "_id">;
export type ElasticSearchHit = SearchHit<ElasticDocument>;
export type ElasticSearchResponse = SearchResponse<ElasticDocument>;

export type HitsOnlySearchResponse = {
  hits: {
    total?: number|SearchTotalHits
    hits: ElasticSearchHit[]
  }
};

const DEBUG_LOG_ELASTIC_QUERIES = false;

let globalClient: Client | null = null;

class ElasticClient {
  private client: Client;

  constructor(client?: Client) {
    if (client) {
      this.client = client;
      return;
    }
    if (!isElasticEnabled()) {
      throw new Error("Elasticsearch is not enabled");
    }

    const cloudId = process.env.private_elasticsearch_cloudId;
    const username = process.env.private_elasticsearch_username;
    const password = process.env.private_elasticsearch_password;

    if (!cloudId || !username || !password) {
      // eslint-disable-next-line no-console
      console.warn("Elastic is enabled, but credentials are missing");
      return;
    }

    if (!globalClient) {
      globalClient = new Client({
        requestTimeout: 600000,
        cloud: {id: cloudId},
        auth: {
          username,
          password,
        },
      });
      if (!globalClient) {
        throw new Error("Failed to connect to Elasticsearch");
      }
    }

    this.client = globalClient;
  }

  getClient() {
    return this.client;
  }

  search(queryData: QueryData): Promise<HitsOnlySearchResponse> {
    const query = new ElasticQuery(queryData);
    const request = query.compile();
    if (DEBUG_LOG_ELASTIC_QUERIES) {
      // eslint-disable-next-line no-console
      console.log("Elastic query:", JSON.stringify(request, null, 2));
    }
    return this.client.search(request);
  }

  async completeSearch<TDocument>(request: SearchRequest, timeoutMs?: number): Promise<SearchResponse<TDocument>> {
    const response = await measureBackend("elastic", signal =>
      this.client.search<TDocument>({...request, allow_partial_search_results: false},
        timeoutMs ? {requestTimeout: timeoutMs, maxRetries: 0, signal} : undefined));
    if (response.timed_out) throw new DOMException("Search timed out before producing complete results", "TimeoutError");
    const failed = response._shards?.failed ?? 0;
    if (failed > 0) {
      const reasons = (response._shards.failures ?? []).map(failure => failure.reason?.reason ?? failure.reason?.type ?? "unknown").join("; ");
      throw new Error(`Search failed on ${failed} shard(s): ${reasons}`);
    }
    return response;
  }
}

export default ElasticClient;
