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
    return await this.getRawDb().tx(async (tx) => {
      const bucket = await tx.one<{ tokens: number, updatedAt: Date, now: Date }>(`
        -- ApiRateLimitBucketsRepo.takeTokens
        INSERT INTO "ApiRateLimitBuckets" AS b ("_id", "createdAt", "key", "tokens", "updatedAt")
        VALUES ($(_id), NOW(), $(key), $(capacity), CLOCK_TIMESTAMP())
        ON CONFLICT ("key") DO UPDATE SET "tokens" = b."tokens"
        RETURNING b."tokens", b."updatedAt", CLOCK_TIMESTAMP() AS "now"
      `, { _id: randomId(), key, capacity: policy.capacity });

      const elapsedSeconds = Math.max(0, (bucket.now.getTime() - bucket.updatedAt.getTime()) / 1000);
      const available = Math.min(policy.capacity, bucket.tokens + (elapsedSeconds * policy.refillPerSecond));
      const granted = Math.min(requested, Math.floor(available));
      const tokensLeft = available - granted;

      await tx.none(`
        -- ApiRateLimitBucketsRepo.takeTokens
        UPDATE "ApiRateLimitBuckets"
        SET "tokens" = $(tokensLeft), "updatedAt" = $(now)
        WHERE "key" = $(key)
      `, { key, tokensLeft, now: bucket.now });

      return { granted, tokensLeft };
    });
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
