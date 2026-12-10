import { NextResponse, type NextRequest } from "next/server";
import { libraryViewQuery, parseLibraryViewQuery } from "@/lib/library/libraryModel";
import { getLibraryView, getLibraryViewItems } from "@/server/library/libraryView";

const FIRST_ITEMS = 60, MAX_ITEMS = 200;
const CACHE_HEADERS = { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" };

/**
 * A Library view with all posts in it, laid out on the server: each group's totals and first items, or with
 * ?group=, offset= and limit=, more of one group's items.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const view = parseLibraryViewQuery(params);
  if (!view) {
    return NextResponse.json({ error: "Bad view" }, { status: 400 });
  }
  const key = libraryViewQuery(view);
  const groupId = params.get("group");
  if (groupId) {
    const offset = Math.max(0, parseInt(params.get("offset") ?? "") || 0);
    const limit = Math.min(MAX_ITEMS, Math.max(1, parseInt(params.get("limit") ?? "") || FIRST_ITEMS));
    return NextResponse.json({ items: await getLibraryViewItems(view, key, groupId, offset, limit) }, { headers: CACHE_HEADERS });
  }
  return NextResponse.json({ groups: await getLibraryView(view, key, FIRST_ITEMS) }, { headers: CACHE_HEADERS });
}
