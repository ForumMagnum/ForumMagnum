import { getForumTypeForPage } from "@/server/utils/pageUtil";
import React from "react";
import AllPostsRoute from './AllPostsRoute';
import PermanentRedirect from '@/components/common/PermanentRedirect';
import { getAllPostsRedirectUrl } from '@/components/posts/allPostsQueryParams';
import { getDefaultMetadata, getMetadataDescriptionFields, getPageTitleFields, getResolverContextForGenerateMetadata } from "@/server/pageMetadata/sharedMetadata";
import type { Metadata } from "next";
import merge from "lodash/merge";
import { siteNameWithArticleSetting } from "@/lib/instanceSettings";
import RouteRoot from "@/components/layout/RouteRoot";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";

export async function generateMetadata(): Promise<Metadata> {
  const forumType = await getForumTypeForPage();
  return merge(
    {},
    await getDefaultMetadata(),
    getMetadataDescriptionFields(`All of ${siteNameWithArticleSetting.get(forumType)}'s posts, filtered and sorted however you want`),
    await getPageTitleFields('All Posts')
  );
}

assertRouteAttributes("/allPosts", {
  whiteBackground: false,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: true,
  hasMarkdownVersion: false,
});

export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const searchParamValues = await searchParams;
  const { currentUser } = await getResolverContextForGenerateMetadata(searchParamValues);
  const redirectUrl = getAllPostsRedirectUrl(searchParamValues, currentUser);
  if (redirectUrl) {
    return <RouteRoot delayedStatusCode>
      {/* Not a permanent (cacheable) redirect, because the target depends on the viewer's saved settings */}
      <PermanentRedirect url={redirectUrl} status={307} />
    </RouteRoot>;
  }
  return <RouteRoot>
    <AllPostsRoute />
  </RouteRoot>;
}
