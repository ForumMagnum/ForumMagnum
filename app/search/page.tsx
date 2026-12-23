import React from "react";
import SearchPage from '@/components/search/SearchPage';
import { getDefaultMetadata, getPageTitleFields } from "@/server/pageMetadata/sharedMetadata";
import type { Metadata } from "next";
import merge from "lodash/merge";
import qs from "qs";
import RouteRoot from "@/components/layout/RouteRoot";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";
import { loadFirstSearchResultsPage } from "@/server/search/firstSearchResultsPage";
import { getForumTypeForPage } from "@/server/utils/pageUtil";

export async function generateMetadata(): Promise<Metadata> {
  return merge({}, await getDefaultMetadata(), await getPageTitleFields('Search'));
}

assertRouteAttributes("/search", {
  whiteBackground: false,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: false,
  hasMarkdownVersion: true,
});

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function SearchPageWithResults({ searchParams }: SearchPageProps) {
  const [searchParamValues, forumType] = await Promise.all([searchParams, getForumTypeForPage()]);
  const urlSearch = qs.stringify(searchParamValues, { arrayFormat: "repeat" });
  const firstResultsPage = await loadFirstSearchResultsPage(urlSearch, forumType === "AlignmentForum");
  return <SearchPage firstResultsPage={firstResultsPage} />;
}

export default function Page({ searchParams }: SearchPageProps) {
  return <RouteRoot>
    <SearchPageWithResults searchParams={searchParams} />
  </RouteRoot>;
}
