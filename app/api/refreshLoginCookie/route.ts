import { LOGIN_TOKEN_COOKIE } from "@/lib/cookies/cookies";
import { loginTokenCookieOptions } from "@/server/vulcan-lib/apollo-server/authentication";
import { cookies } from "next/headers";

/**
 * Sets the login cookie to the value it already has, but with our current
 * cookie flags. See refreshLegacyLoginCookie in initClient.ts.
 */
export async function POST() {
  const cookieStore = await cookies();
  const loginToken = cookieStore.get(LOGIN_TOKEN_COOKIE)?.value;
  if (loginToken) {
    cookieStore.set(LOGIN_TOKEN_COOKIE, loginToken, loginTokenCookieOptions);
  }
  return new Response(null, { status: 204 });
}
