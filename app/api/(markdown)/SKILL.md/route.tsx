import { readingGuideMarkdown } from "@/server/markdownApi/agentDocs/readingGuide";
import { createMarkdownResponse } from "@/server/markdownApi/apiUtil";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  return createMarkdownResponse(readingGuideMarkdown(getSiteUrlFromReq(req)));
}
