import { updateMissingContentEmbeddings } from "@/server/contentEmbeddings";
import { checkCronRequestAuthorization } from "@/server/utils/cronAuth";
import type { NextRequest } from "next/server";

export const maxDuration = 800;

export async function GET(request: NextRequest) {
  const authError = checkCronRequestAuthorization(request);
  if (authError) {
    return authError;
  }

  await updateMissingContentEmbeddings();

  return new Response("OK", { status: 200 });
}
