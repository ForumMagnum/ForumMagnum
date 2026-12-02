import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import type { NextRequest } from "next/server";
import { getUserFromReq } from "@/server/vulcan-lib/apollo-server/getUserFromReq";

const responseHeaders = { "Cache-Control": "private, no-store" };

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return Response.json({error: "This request must come from LessWrong."}, {status: 403, headers: responseHeaders});
  }
  const user = await getUserFromReq(request);
  if (!user) {
    return Response.json({error: "Sign in to join library visitors."}, {status: 401, headers: responseHeaders});
  }
  const secret = process.env.LIBRARY_IDENTITY_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    return Response.json({error: "Library sign-in is temporarily unavailable."}, {status: 503, headers: responseHeaders});
  }
  const name = user.displayName.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, "").trim().slice(0, 250);
  if (!name) {
    return Response.json({error: "Your account needs a display name to join library visitors."}, {status: 422, headers: responseHeaders});
  }
  const ticket = jwt.sign({name}, secret, {
    algorithm: "HS256",
    subject: user._id,
    issuer: "lesswrong-review-library",
    audience: "lesswrong-explore",
    expiresIn: 88,
    jwtid: randomUUID(),
  });
  return Response.json({ticket}, {headers: responseHeaders});
}
