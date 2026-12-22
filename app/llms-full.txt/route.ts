import { draftEditingGuideMarkdown } from "@/server/markdownApi/agentDocs/draftEditingGuide";
import { readingGuideMarkdown } from "@/server/markdownApi/agentDocs/readingGuide";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  const urlPrefix = getSiteUrlFromReq(req);
  return new Response(`${readingGuideMarkdown(urlPrefix)}\n${draftEditingGuideMarkdown(urlPrefix)}`);
}
