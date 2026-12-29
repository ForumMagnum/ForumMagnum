import { FORUM_WIDE_CACHE_TAG } from "@/lib/postPageCache/config";
import { isEmptySearch } from "@/lib/search/NativeSearchClient";
import { queryRequestSchema } from "@/lib/search/searchRequestSchemas";
import { runSearchRequest } from "@/server/search/searchRequest";
import type { NextRequest } from "next/server";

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
    "Cache-Control": "private, max-age=0, must-revalidate",
    "Vercel-CDN-Cache-Control": "max-age=3600, stale-while-revalidate=86400",
    "Vercel-Cache-Tag": FORUM_WIDE_CACHE_TAG,
  });
}
