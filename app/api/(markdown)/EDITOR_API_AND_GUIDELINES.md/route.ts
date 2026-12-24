import { draftEditingGuideMarkdown } from "@/server/markdownApi/agentDocs/draftEditingGuide";
import { createMarkdownResponse } from "@/server/markdownApi/apiUtil";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  return createMarkdownResponse(draftEditingGuideMarkdown(getSiteUrlFromReq(req)));
}
