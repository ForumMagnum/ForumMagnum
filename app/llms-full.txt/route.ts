import { draftEditingGuideMarkdown } from "@/server/markdownApi/agentDocs/draftEditingGuide";
import { readingGuideMarkdown } from "@/server/markdownApi/agentDocs/readingGuide";
import { createMarkdownResponse } from "@/server/markdownApi/apiUtil";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  const urlPrefix = getSiteUrlFromReq(req);
  return createMarkdownResponse(`${readingGuideMarkdown(urlPrefix)}\n${draftEditingGuideMarkdown(urlPrefix)}`);
}
