import React from "react";
import type { Metadata } from "next";
import merge from "lodash/merge";
import ReactIconsPreviewPage from "@/components/votes/lwReactions/ReactIconsPreviewPage";
import RouteRoot from "@/components/layout/RouteRoot";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";
import { getDefaultMetadata, getPageTitleFields } from "@/server/pageMetadata/sharedMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return merge({}, await getDefaultMetadata(), await getPageTitleFields('New react icons'), { robots: { index: false } });
}

assertRouteAttributes("/reactIconsPreview", {
  whiteBackground: true,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: false,
  hasMarkdownVersion: false,
});

export default function Page() {
  return <RouteRoot>
    <ReactIconsPreviewPage />
  </RouteRoot>
}
