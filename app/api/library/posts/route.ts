import { getLibraryAllPosts } from "@/server/library/libraryData";
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(await getLibraryAllPosts(), {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
