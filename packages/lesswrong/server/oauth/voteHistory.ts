import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

export const VOTE_HISTORY_SCOPE = "lesswrong:read-vote-history";

export const VOTE_HISTORY_MINUTES = 30;

export function voteHistoryResource(req: NextRequest) {
  return `${getSiteUrlFromReq(req)}/api/voteHistory`;
}
