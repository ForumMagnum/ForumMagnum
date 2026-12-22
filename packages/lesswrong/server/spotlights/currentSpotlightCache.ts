import { unstable_cache, updateTag } from "next/cache";
import { print } from "graphql";
import { gql } from "@/lib/generated/gql-codegen";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { normalizeQueryResult } from "@/lib/utils/jsonUtils";
import { runQuery } from "@/server/vulcan-lib/query";

const CURRENT_SPOTLIGHT_CACHE_TAG = "current-spotlight";

const DisplaySpotlightQuery = gql(`
  query DisplaySpotlightQuery {
    currentSpotlight {
      ...SpotlightDisplay
    }
  }
`);

async function fetchCurrentSpotlight(forumType: ForumTypeString): Promise<SpotlightDisplay | null> {
  const { data } = await runQuery(DisplaySpotlightQuery, {}, { forumType });
  return normalizeQueryResult(data?.currentSpotlight ?? null);
}

/**
 * The spotlight to show on the front page. The result is shared between all
 * visitors, so the query runs with a logged-out context and SpotlightDisplay
 * must not contain anything that depends on the viewer. Entries outlive
 * deployments, so the query text is part of the key: a deployment that
 * changes the fragment doesn't get results in the old shape.
 */
export const getCurrentSpotlight = unstable_cache(fetchCurrentSpotlight, [print(DisplaySpotlightQuery)], {
  revalidate: 120,
  tags: [CURRENT_SPOTLIGHT_CACHE_TAG],
});

export async function expireCurrentSpotlightCache() {
  'use server';
  updateTag(CURRENT_SPOTLIGHT_CACHE_TAG);
}
