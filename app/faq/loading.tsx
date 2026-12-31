import React from "react";
import RouteRoot from "@/components/layout/RouteRoot";
import FaqPageLoadingPreview from "@/components/posts/PostsPage/FaqPageLoadingPreview";
import { assertRouteHasWhiteBackground } from "@/lib/routeChecks/routeBackgroundColors";

assertRouteHasWhiteBackground("/faq");

export default async function FaqLoadingPage() {
  return <RouteRoot delayedStatusCode>
    <FaqPageLoadingPreview/>
  </RouteRoot>;
}
