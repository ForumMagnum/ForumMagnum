import { readingGuideMarkdown } from "@/server/markdownApi/agentDocs/readingGuide";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  return new Response(readingGuideMarkdown(getSiteUrlFromReq(req)));
}
