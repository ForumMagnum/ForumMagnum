import React from "react";
import RouteRoot from "@/components/layout/RouteRoot";
import PostsRouteLoadingPreview from "@/components/posts/PostsPage/PostsRouteLoadingPreview";
import { assertRouteHasWhiteBackground } from "@/lib/routeChecks/routeBackgroundColors";

assertRouteHasWhiteBackground("/posts/[_id]");

export default async function PostsLoadingPage() {
  return <RouteRoot
    delayedStatusCode
  >
    <PostsRouteLoadingPreview/>
  </RouteRoot>;
}
