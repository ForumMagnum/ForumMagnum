import { userVotesSelector } from "@/lib/collections/votes/views";
import Votes from "@/server/collections/votes/collection";
import { OAuthError, validateAccessToken } from "@/server/oauth/oauthProvider";
import { VOTE_HISTORY_SCOPE, voteHistoryResource } from "@/server/oauth/voteHistory";
import type { NextRequest } from "next/server";

const PAGE_SIZE = 500;

function unauthorized() {
  return Response.json({ error: "invalid_token" }, {
    status: 401,
    headers: { "WWW-Authenticate": "Bearer" },
  });
}

export async function GET(req: NextRequest) {
  const bearer = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i);
  if (!bearer) return unauthorized();

  let token;
  try {
    token = await validateAccessToken(bearer[1]);
  } catch (error) {
    if (error instanceof OAuthError) return unauthorized();
    throw error;
  }

  if (token.scope !== VOTE_HISTORY_SCOPE) {
    return Response.json({ error: "insufficient_scope" }, {
      status: 403,
      headers: { "WWW-Authenticate": `Bearer scope="${VOTE_HISTORY_SCOPE}"` },
    });
  }
  if (!token.userId || token.resource !== voteHistoryResource(req)) return unauthorized();

  const after = req.nextUrl.searchParams.get("after");
  if (after !== null && !/^[a-zA-Z0-9_-]{1,128}$/.test(after)) {
    return Response.json({ error: "invalid_cursor" }, { status: 400 });
  }

  const rows = await Votes.find({
    ...userVotesSelector(token.userId, ["Posts", "Comments"]),
    voteType: { $ne: "neutral" },
    ...(after ? { _id: { $gt: after } } : {}),
  }, { sort: { _id: 1 }, limit: PAGE_SIZE + 1 }, {
    _id: 1, collectionName: 1, documentId: 1, voteType: 1, power: 1, votedAt: 1,
  }).fetch();

  const votes = rows.slice(0, PAGE_SIZE);
  return Response.json({
    votes,
    nextCursor: rows.length > PAGE_SIZE ? votes[PAGE_SIZE - 1]._id : null,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
