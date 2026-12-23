import React from "react";
import SearchPage from '@/components/search/SearchPage';
import { getDefaultMetadata, getPageTitleFields } from "@/server/pageMetadata/sharedMetadata";
import type { Metadata } from "next";
import merge from "lodash/merge";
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

type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

async function SearchPageWithResults({ searchParams }: { searchParams: PageSearchParams }) {
  const [searchParamValues, forumType] = await Promise.all([searchParams, getForumTypeForPage()]);
  const urlSearch = new URLSearchParams(Object.entries(searchParamValues)
    .flatMap(([name, value]) => [value ?? []].flat().map(singleValue => [name, singleValue]))).toString();
  return <SearchPage firstResultsPage={await loadFirstSearchResultsPage(urlSearch, forumType === "AlignmentForum")} />;
}

export default function Page({ searchParams }: { searchParams: PageSearchParams }) {
  return <RouteRoot>
    <SearchPageWithResults searchParams={searchParams} />
  </RouteRoot>;
}
