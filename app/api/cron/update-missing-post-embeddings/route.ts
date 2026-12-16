import { backfillResearchEmbeddings } from "@/server/search/researchEmbeddings";
import { hasEmbeddingsForRecommendations, updateMissingPostEmbeddings } from "@/server/embeddings";
import type { NextRequest } from "next/server";
import { checkCronRequestAuthorization } from "@/server/utils/cronAuth";

export async function GET(request: NextRequest) {
  const authError = checkCronRequestAuthorization(request);
  if (authError) {
    return authError;
  }

  if (hasEmbeddingsForRecommendations()) {
    await updateMissingPostEmbeddings();
  }

  if (process.env.ENABLE_RESEARCH_INDEXING === "true") {
    await backfillResearchEmbeddings("post", {dryRun: false, limit: 32});
    await backfillResearchEmbeddings("comment", {dryRun: false, limit: 32});
  }

  return new Response('OK', { status: 200 });
}
