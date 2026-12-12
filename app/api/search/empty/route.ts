import { isEmptySearch, queryRequestSchema } from "@/lib/search/NativeSearchClient";
import { runSearchRequest } from "@/server/search/searchRequest";
import type { NextRequest } from "next/server";

/**
 * The search page's empty searches (no query, no date bounds) as a GET, so
 * that Vercel's CDN caches them: the same for every visitor, and they are
 * what the search page and the search modal open with.
 */
export async function GET(req: NextRequest) {
  let body: unknown;
  try {
    body = JSON.parse(req.nextUrl.searchParams.get("request") ?? "");
  } catch {
    return new Response("Expected a search request in ?request=", { status: 400 });
  }
  const parsed = queryRequestSchema.safeParse(body);
  if (!parsed.success || parsed.data.t !== "Unified" || !isEmptySearch(parsed.data.queries)) {
    return new Response("Expected a unified search without a query or dates", { status: 400 });
  }
  return await runSearchRequest(parsed.data, {
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=3600",
  });
}
