import { getForumTypeForPage } from "@/server/utils/pageUtil";
import React from "react";
import { notFound } from "next/navigation";
import PostsSingleRoute from '@/components/posts/PostsSingleRoute';
import RouteRoot from "@/components/layout/RouteRoot";
import { privacyPostIdSetting } from "@/lib/instanceSettings";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";

assertRouteAttributes("/privacy", {
  whiteBackground: true,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: false,
  hasMarkdownVersion: false,
});

export default async function Page() {
  const forumType = await getForumTypeForPage();
  const postId = privacyPostIdSetting.get(forumType);
  if (!postId) notFound();
  return <RouteRoot delayedStatusCode>
    <PostsSingleRoute _id={postId} />
  </RouteRoot>;
}
