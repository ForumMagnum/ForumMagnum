"use client";
import { useForumType } from '@/components/hooks/useForumType';
import React, { use } from 'react';
import classNames from 'classnames';
import { DelayedLoading } from '../common/DelayedLoading';
import ErrorBoundary from '../common/ErrorBoundary';
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import { PopperPortalProvider } from '../common/LWPopper';
import { isFullscreenRoute, isRouteWithLeftNavigationColumn, isSunshineSidebarRoute } from '@/lib/routeChecks';
import DeferRender from '../common/DeferRender';
import NavigationStandalone from '../common/TabNavigationMenu/NavigationStandalone';
import { usePrerenderablePathname } from '../next/usePrerenderablePathname';
import { useCurrentUser } from '../common/withUser';
import { userCanDo } from '@/lib/vulcan-users/permissions';
import dynamic from 'next/dynamic';
import { HideNavigationSidebarContext } from './HideNavigationSidebarContextProvider';

const SunshineSidebar = dynamic(() => import("../sunshineDashboard/SunshineSidebar"), { ssr: false });

export const RouteRootClient = ({fullscreen, children}: {
  fullscreen: boolean
  children: React.ReactNode
}) => {
  const { isLW } = useForumType();
  const pathname = usePrerenderablePathname();
  const standaloneNavigation = isRouteWithLeftNavigationColumn(pathname);
  const shouldUseGridLayout = standaloneNavigation;

  const currentUser = useCurrentUser();
  const renderSunshineSidebar = isSunshineSidebarRoute(pathname) && !!(userCanDo(currentUser, 'posts.moderate.all') || currentUser?.groups?.includes('alignmentForumAdmins')) && !currentUser?.hideSunshineSidebar;
  
  const hideNavigationSidebar = !!use(HideNavigationSidebarContext)?.hideNavigationSidebar;

  const isFullscreen = isFullscreenRoute(pathname);

  return <PopperPortalProvider>
    <div className={classNames("max-w-full overflow-x-clip", isFullscreen && "flex min-h-0 flex-1 flex-col")}>
    <LeftAndRightSidebarsWrapper
      sidebarsEnabled={shouldUseGridLayout}
      fullscreen={isFullscreen}
      leftSidebar={
        standaloneNavigation && <SuspenseWrapper fallback={<span/>} name="NavigationStandalone" >
          <DeferRender ssr={true} clientTiming='mobile-aware'>
            <SuspenseWrapper name="NavigationStandalone">
              <NavigationStandalone
                sidebarHidden={hideNavigationSidebar}
                iconOnlyNavigation={isLW}
              />
            </SuspenseWrapper>
          </DeferRender>
        </SuspenseWrapper>
      }
      rightSidebar={
        renderSunshineSidebar && <div className={classNames(
          "hidden [grid-area:rightSidebar] lg:block",
          // Reserve the sidebar's column before its deferred content and queries load.
          "w-[210px]",
        )}>
          <DeferRender ssr={false}>
            <SuspenseWrapper name="SunshineSidebar">
              <SunshineSidebar/>
            </SuspenseWrapper>
          </DeferRender>
        </div>
      }
    >
      <div className={classNames(
        "RouteRootClient-centralColumn mx-auto [grid-area:main]",
        // Make sure the background extends to the bottom of the page, I'm sure there is a better way to do this
        // but almost all pages are bigger than this anyway so it's not that important
        "min-h-[calc(100vh_-_var(--header-height))]",
        fullscreen ? "h-full p-0" : "pt-[50px] max-md:px-2 max-md:pt-2.5",
      )}>
        <ErrorBoundary>
          <SuspenseWrapper name="Route" fallback={<DelayedLoading/>}>
            {children}
          </SuspenseWrapper>
        </ErrorBoundary>
      </div>
    </LeftAndRightSidebarsWrapper>
  </div>
  </PopperPortalProvider>
}

function LeftAndRightSidebarsWrapper({sidebarsEnabled, fullscreen, leftSidebar, rightSidebar, children}: {
  sidebarsEnabled: boolean
  fullscreen: boolean
  leftSidebar: React.ReactNode
  rightSidebar: React.ReactNode
  children: React.ReactNode
}) {
  const { isLW } = useForumType();
  // ea-forum-look-here There used to be a column-sizing special case for the EA Forum front page here, which is no present.
  const navigationHasIconOnlyVersion = isLW;

  return <div className={classNames(
    sidebarsEnabled && "supports-[grid-template-areas:'title']:grid supports-[grid-template-areas:'title']:grid-cols-[minmax(0,min-content)_minmax(0,1fr)_minmax(0,min-content)_minmax(0,7fr)_minmax(0,min-content)] supports-[grid-template-areas:'title']:[grid-template-areas:'navSidebar_..._main_imageGap_rightSidebar']",
    !navigationHasIconOnlyVersion && sidebarsEnabled && "max-lg:block",
    navigationHasIconOnlyVersion && sidebarsEnabled && "max-md:block",
    fullscreen && "grow basis-0 overflow-auto max-sm:overflow-visible",
  )}>
    {leftSidebar}
    {children}
    {rightSidebar}
  </div>
}
