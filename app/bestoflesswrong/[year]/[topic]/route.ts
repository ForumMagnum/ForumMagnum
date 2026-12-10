import { NextResponse, type NextRequest } from "next/server";
import { bestOfLessWrongLibraryUrl } from "@/lib/library/libraryUrls";

export async function GET(req: NextRequest, { params }: { params: Promise<{ year: string, topic: string }> }) {
  const { year, topic } = await params;
  return NextResponse.redirect(new URL(bestOfLessWrongLibraryUrl(year, topic), req.url));
}
