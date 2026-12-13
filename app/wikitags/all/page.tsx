import React from "react";
import AllWikiTagsPage from '@/components/tagging/AllWikiTagsPage';
import { getDefaultMetadata, getPageTitleFields } from "@/server/pageMetadata/sharedMetadata";
import type { Metadata } from "next";
import merge from "lodash/merge";
import RouteRoot from "@/components/layout/RouteRoot";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";
import { getForumTypeForPage } from "@/server/utils/pageUtil";
import { getWikiLabels } from "@/lib/wikiLabels";

export async function generateMetadata(): Promise<Metadata> {
  return merge({}, await getDefaultMetadata(), await getPageTitleFields(`${getWikiLabels(await getForumTypeForPage()).section} Portal`));
}

assertRouteAttributes("/wikitags/all", {
  whiteBackground: false,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: false,
  hasMarkdownVersion: false,
});

export default function Page() {
  return <RouteRoot>
    <AllWikiTagsPage />
  </RouteRoot>;
}
