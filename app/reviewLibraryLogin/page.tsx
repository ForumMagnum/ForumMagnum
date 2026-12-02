import React from "react";
import type { Metadata } from "next";
import RouteRoot from "@/components/layout/RouteRoot";
import ReviewLibraryLogin from "@/components/seasonal/annualReview/ReviewLibraryLogin";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";

export const metadata: Metadata = {
  title: "Join LessWrong Library visitors",
  robots: {index: false, follow: false},
};

assertRouteAttributes("/reviewLibraryLogin", {
  whiteBackground: false,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: false,
  hasMarkdownVersion: false,
});

export default function Page() {
  return <RouteRoot><ReviewLibraryLogin /></RouteRoot>;
}
