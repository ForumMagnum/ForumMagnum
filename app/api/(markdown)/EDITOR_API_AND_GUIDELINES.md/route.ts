import { draftEditingGuideMarkdown } from "@/server/markdownApi/agentDocs/draftEditingGuide";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  return new Response(draftEditingGuideMarkdown(getSiteUrlFromReq(req)));
}
