import { NextResponse, type NextRequest } from "next/server";
import { bestOfLessWrongLibraryUrl } from "@/lib/library/libraryUrls";

export function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const target = bestOfLessWrongLibraryUrl(searchParams.get("year") ?? undefined, searchParams.get("category") ?? undefined);
  return NextResponse.redirect(new URL(target, req.url));
}
