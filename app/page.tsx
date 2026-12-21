import { getForumTypeForPage } from "@/server/utils/pageUtil";
import React from "react";
import HomePageWithDesignChat from "@/components/common/HomePageWithDesignChat";
import LWHome from "@/components/common/LWHome";
import RouteRoot from "@/components/layout/RouteRoot";
import AlignmentForumHome from "@/components/alignment-forum/AlignmentForumHome";
import { forumSelect } from "@/lib/forumTypeUtils";
import { assertRouteAttributes } from "@/lib/routeChecks/assertRouteAttributes";
import type { ForumTypeString } from "@/lib/instanceSettings";
import DismissibleSpotlightItem from "@/components/spotlights/DismissibleSpotlightItem";
import { expireCurrentSpotlightCache, getCurrentSpotlight } from "@/server/spotlights/currentSpotlightCache";

assertRouteAttributes("/", {
  whiteBackground: false,
  hasLinkPreview: false,
  hasPingbacks: false,
  hasLeftNavigationColumn: true,
  hasMarkdownVersion: true,
});

async function HomeSpotlight({ forumType }: { forumType: ForumTypeString }) {
  const spotlight = await getCurrentSpotlight(forumType);
  return spotlight && <DismissibleSpotlightItem spotlight={spotlight} refetchSpotlight={expireCurrentSpotlightCache} />;
}

export default async function Home({ searchParams }: {
  searchParams?: Promise<{
    classicHome?: string | string[] | undefined;
    theme?: string | string[] | undefined;
    openCustomize?: string | string[] | undefined;
  }>;
}) {
  const forumType = await getForumTypeForPage();
  const params = searchParams ? await searchParams : undefined;
  const openCustomizeParam = Array.isArray(params?.openCustomize) ? params?.openCustomize[0] : params?.openCustomize;
  const spotlight = <HomeSpotlight forumType={forumType} />;

  return <RouteRoot>
    {forumSelect({
      AlignmentForum: <AlignmentForumHome/>,
      LessWrong: <HomePageWithDesignChat initialIsOpen={Boolean(openCustomizeParam)} spotlight={spotlight} />,
      default: <LWHome spotlight={spotlight} />,
    }, forumType)}
  </RouteRoot>;
}
