import { updateMissingPostContentEmbeddings } from "@/server/contentEmbeddings";
import { checkCronRequestAuthorization } from "@/server/utils/cronAuth";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const authError = checkCronRequestAuthorization(request);
  if (authError) {
    return authError;
  }

  await updateMissingPostContentEmbeddings();

  return new Response("OK", { status: 200 });
}
