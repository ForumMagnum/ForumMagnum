import React from "react";
import RouteRoot from "@/components/layout/RouteRoot";
import AboutPageLoadingPreview from "@/components/posts/PostsPage/AboutPageLoadingPreview";
import { assertRouteHasWhiteBackground } from "@/lib/routeChecks/routeBackgroundColors";

assertRouteHasWhiteBackground("/about");

export default async function AboutLoadingPage() {
  return <RouteRoot delayedStatusCode>
    <AboutPageLoadingPreview/>
  </RouteRoot>;
}
