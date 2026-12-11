import AbstractRepo from "./AbstractRepo";
import ApiRateLimitBuckets from "@/server/collections/apiRateLimitBuckets/collection";
import { recordPerfMetrics } from "./perfMetricWrapper";
import { randomId } from "@/lib/random";

export interface TokenBucketPolicy {
  capacity: number
  refillPerSecond: number
}

export interface TokenBucketGrant {
  granted: number
  tokensLeft: number
}

class ApiRateLimitBucketsRepo extends AbstractRepo<"ApiRateLimitBuckets"> {
  constructor() {
    super(ApiRateLimitBuckets);
  }

  /**
   * Take up to `requested` tokens from the bucket named `key`, refilling it
   * for the time since it was last used. Grants fewer than requested (possibly
   * zero) when the bucket runs short. A bucket that doesn't exist yet starts
   * full.
   */
  async takeTokens(key: string, policy: TokenBucketPolicy, requested: number): Promise<TokenBucketGrant> {
    return await this.getRawDb().one<TokenBucketGrant>(`
      -- ApiRateLimitBucketsRepo.takeTokens
      WITH clock AS (
        SELECT CLOCK_TIMESTAMP() AS "now"
      ), previous AS (
        SELECT "tokens", "updatedAt" FROM "ApiRateLimitBuckets" WHERE "key" = $(key) FOR UPDATE
      ), available AS (
        SELECT
          clock."now",
          COALESCE(
            LEAST($(capacity), previous."tokens" + GREATEST(0, EXTRACT(EPOCH FROM clock."now" - previous."updatedAt")) * $(refillPerSecond)),
            $(capacity)
          ) AS "tokens"
        FROM clock LEFT JOIN previous ON TRUE
      ), taken AS (
        SELECT "now", LEAST($(requested), FLOOR("tokens"))::INTEGER AS "granted", "tokens" FROM available
      )
      INSERT INTO "ApiRateLimitBuckets" AS b ("_id", "createdAt", "key", "tokens", "updatedAt")
      SELECT $(_id), NOW(), $(key), "tokens" - "granted", "now" FROM taken
      ON CONFLICT ("key") DO UPDATE SET "tokens" = EXCLUDED."tokens", "updatedAt" = EXCLUDED."updatedAt"
      RETURNING (SELECT "granted" FROM taken) AS "granted", b."tokens" AS "tokensLeft"
    `, { _id: randomId(), key, requested, ...policy });
  }

  async deleteBucketsUnusedSince(cutoff: Date): Promise<void> {
    await this.none(`
      -- ApiRateLimitBucketsRepo.deleteBucketsUnusedSince
      DELETE FROM "ApiRateLimitBuckets"
      WHERE "updatedAt" < $(cutoff)
    `, { cutoff });
  }
}

recordPerfMetrics(ApiRateLimitBucketsRepo);

export default ApiRateLimitBucketsRepo;
