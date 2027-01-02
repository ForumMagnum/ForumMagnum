import React from "react";
import type { Metadata } from "next";
import merge from "lodash/merge";
import ReactPalettePreviewPage from "@/components/votes/lwReactions/ReactPalettePreviewPage";
import RouteRoot from "@/components/layout/RouteRoot";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";
import { getDefaultMetadata, getPageTitleFields } from "@/server/pageMetadata/sharedMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return merge({}, await getDefaultMetadata(), await getPageTitleFields('New reacts in the palette'), { robots: { index: false } });
}

assertRouteAttributes("/reactPalettePreview", {
  whiteBackground: true,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: false,
  hasMarkdownVersion: false,
});

export default function Page() {
  return <RouteRoot>
    <ReactPalettePreviewPage />
  </RouteRoot>
}
