import { BlockList, isIPv4, isIPv6 } from "node:net";
import ApiRateLimitBucketsRepo, { type TokenBucketPolicy } from "@/server/repos/ApiRateLimitBucketsRepo";

/**
 * Who is calling. External callers (MCP clients, markdown page requests) are
 * rate limited; the on-site model is our own server reading on behalf of a
 * comment thread, and is not.
 */
export type AgentApiCaller =
  | { kind: "external", userId: string | null, ip: string }
  | { kind: "onSiteModel" };

export type IpRange = "anthropic" | "other";

export interface RateLimitDecision {
  granted: number
  retryAfterSeconds: number | null
}

interface RateLimitBucket {
  key: string
  policy: TokenBucketPolicy
}

const signedInPolicy: TokenBucketPolicy = { capacity: 300, refillPerSecond: 5 };
const anonymousPerIpPolicy: TokenBucketPolicy = { capacity: 150, refillPerSecond: 2 };
const anthropicSharedPolicy: TokenBucketPolicy = { capacity: 3000, refillPerSecond: 50 };

/** Long enough that every bucket has refilled completely, so deleting it changes nothing. */
const RATE_LIMIT_BUCKET_IDLE_MS = 60 * 60 * 1000;

const anthropicAddresses = new BlockList();
anthropicAddresses.addSubnet("160.79.104.0", 21, "ipv4");

const IPV4_MAPPED_PREFIX = "::ffff:";

function unmapIpv4(ip: string): string {
  const lowercased = ip.toLowerCase();
  if (lowercased.startsWith(IPV4_MAPPED_PREFIX) && isIPv4(lowercased.slice(IPV4_MAPPED_PREFIX.length))) {
    return lowercased.slice(IPV4_MAPPED_PREFIX.length);
  }
  return ip;
}

function ipv6NetworkPrefix(ip: string): string {
  const [head, tail = ""] = ip.toLowerCase().split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups = tail ? tail.split(":") : [];
  const zeroGroups: string[] = Array(8 - headGroups.length - tailGroups.length).fill("0");
  const groups = [...headGroups, ...zeroGroups, ...tailGroups];
  return groups.slice(0, 4).map(group => parseInt(group, 16).toString(16)).join(":");
}

export function getIpRange(ip: string): IpRange {
  const address = unmapIpv4(ip);
  return isIPv4(address) && anthropicAddresses.check(address, "ipv4") ? "anthropic" : "other";
}

/**
 * IPv6 clients usually control a whole /64, so they share one bucket per /64
 * rather than getting one per address.
 */
function getAnonymousBucketKey(ip: string): string {
  const address = unmapIpv4(ip);
  if (isIPv4(address)) {
    return `ip:${address}`;
  }
  if (isIPv6(address)) {
    return `ip6:${ipv6NetworkPrefix(address)}::/64`;
  }
  throw new Error(`Not an IP address: ${ip}`);
}

function getRateLimitBucket(userId: string | null, ip: string): RateLimitBucket {
  if (userId) {
    return { key: `user:${userId}`, policy: signedInPolicy };
  }
  if (getIpRange(ip) === "anthropic") {
    return { key: "anthropic", policy: anthropicSharedPolicy };
  }
  return { key: getAnonymousBucketKey(ip), policy: anonymousPerIpPolicy };
}

export async function takeRateLimitTokens(caller: AgentApiCaller, requested: number): Promise<RateLimitDecision> {
  if (caller.kind === "onSiteModel") {
    return { granted: requested, retryAfterSeconds: null };
  }
  const { key, policy } = getRateLimitBucket(caller.userId, caller.ip);
  const { granted, tokensLeft } = await new ApiRateLimitBucketsRepo().takeTokens(key, policy, requested);
  if (granted === requested) {
    return { granted, retryAfterSeconds: null };
  }
  const tokensStillNeeded = Math.min(requested - granted, policy.capacity) - tokensLeft;
  return { granted, retryAfterSeconds: Math.ceil(tokensStillNeeded / policy.refillPerSecond) };
}

export async function deleteIdleRateLimitBuckets(): Promise<void> {
  await new ApiRateLimitBucketsRepo().deleteBucketsUnusedSince(new Date(Date.now() - RATE_LIMIT_BUCKET_IDLE_MS));
}
