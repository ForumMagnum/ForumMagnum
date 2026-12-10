import type { NextRequest } from "next/server";
import { checkCronRequestAuthorization } from "@/server/utils/cronAuth";
import { generateMissingNarrationEpisodes } from "@/server/narration/narrationEpisodes";

export const maxDuration = 800;

export async function GET(request: NextRequest) {
  const authError = checkCronRequestAuthorization(request);
  if (authError) {
    return authError;
  }

  await generateMissingNarrationEpisodes();

  return new Response('OK', { status: 200 });
}
