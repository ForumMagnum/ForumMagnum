import { useForumType } from '@/components/hooks/useForumType';
import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useCurrentUser } from '../common/withUser';
import { Link } from '../../lib/reactRouterWrapper';
import { useLocation } from '../../lib/routeUtil';
import { AnalyticsContext, useTracking } from '../../lib/analyticsEvents';
import { FilterSettings } from '../../lib/filterSettings';
import { useFilterSettings } from '../hooks/useFilterSettings';
import moment from '../../lib/moment-timezone';
import { useCurrentTime } from '../../lib/utils/timeUtil';
import { AllowHidingFrontPagePostsContext } from '../dropdowns/posts/PostActions';
import classNames from 'classnames';
import {useUpdateCurrentUser} from "../hooks/useUpdateCurrentUser";
import { PostFeedDetails, homepagePostFeedsSetting, frontpageDaysAgoCutoffSetting } from '@/lib/instanceSettings';
import { useContinueReading } from '../recommendations/withContinueReading';
import { userIsAdmin } from '../../lib/vulcan-users/permissions';
import TabPicker, { TabRecord } from './TabPicker';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { RECOMBEE_SETTINGS_COOKIE, SELECTED_FRONTPAGE_TAB_COOKIE } from '../../lib/cookies/cookies';
import { RecombeeConfiguration } from '../../lib/collections/users/recommendationSettings';
import isEqual from 'lodash/isEqual';
import { capitalize } from "../../lib/vulcan-lib/utils";
import SingleColumnSection from "./SingleColumnSection";
import PostsList2 from "../posts/PostsList2";
import TagFilterSettings from "../tagging/TagFilterSettings";
import { HomePostsList } from "../posts/HomePostsList";
import RecombeePostsListSettings from "../posts/RecombeePostsListSettings";
import BookmarksList from "../bookmarks/BookmarksList";
import ContinueReadingList from "../recommendations/ContinueReadingList";
import { SuspenseWrapper } from './SuspenseWrapper';
import { registerComponent } from '@/lib/vulcan-lib/components';
import AnalyticsInViewTracker from './AnalyticsInViewTracker';
import UltraFeedSubscriptionsFeed from '../ultraFeed/UltraFeedSubscriptionsFeed';
import { useUltraFeedSettings } from '../hooks/useUltraFeedSettings';
import SubscribedHideReadCheckbox from '../ultraFeed/SubscribedHideReadCheckbox';
import UltraFeedMainFeed from '../ultraFeed/UltraFeedMainFeed';
import UltraFeedWrappers from '../ultraFeed/UltraFeedWrappers';
import UltraFeedSettings from '../ultraFeed/UltraFeedSettings';
import UltraFeedFollowingSettings from '../ultraFeed/UltraFeedFollowingSettings';
import { IsReturningVisitorContext } from '@/components/layout/IsReturningVisitorContextProvider';
import ErrorBoundary from './ErrorBoundary';
import UltraFeedErrorFallback from '../ultraFeed/UltraFeedErrorFallback';
import ForumIcon from './ForumIcon';
import LWTooltip from './LWTooltip';
import PostsListDebugSettings from '../posts/PostsListDebugSettings';
import { PostsListDebugContext, getDebugScoringOverrides, hasCustomDebugOptions } from '../posts/postsListDebugContext';
import { usePostsListDebugOptions } from '../posts/usePostsListDebugOptions';
import { getFrontpageScoringDefaults } from '@/lib/scoring';

// Key is the algorithm/tab name
type RecombeeCookieSettings = [string, RecombeeConfiguration][];

const advancedSortingText = "Advanced Sorting/Filtering";

const defaultLimit = 13;

const postsListDebugTabs = ['forum-classic', 'recombee-hybrid', 'recombee-lesswrong-custom'];

function getDefaultDesktopFilterSettingsVisibility(currentUser: UsersCurrent | null) {
  if (!currentUser) {
    return false;
  }

  // Hide unless user has explicitly set it to visible
  return currentUser?.hideFrontpageFilterSettingsDesktop === false;
}

type Platform = 'mobile' | 'desktop';

type PlatformSettingsVisibility<T extends Platform> = {
  [k in T as `${k}SettingsVisible`]: boolean;
};

type PlatformSettingsVisibilityToggle<T extends Platform> = {
  [k in T as `toggle${Capitalize<k>}SettingsVisible`]: (newVisibilityState: boolean) => void;
};

type PlatformSettingsVisibilityState<T extends Platform> = PlatformSettingsVisibility<T> & PlatformSettingsVisibilityToggle<T>;

function useDefaultSettingsVisibility<T extends Platform>(currentUser: UsersCurrent | null, platform: T, selectedAlgorithm?: string): PlatformSettingsVisibilityState<T> {
  const updateCurrentUser = useUpdateCurrentUser();
  const [tabSettingsVisible, setTabSettingsVisible] = useState(
    platform === 'mobile'
      ? false
      : getDefaultDesktopFilterSettingsVisibility(currentUser)
  );

  const toggleSettingsVisible = useCallback((newVisibilityState: boolean) => {
    setTabSettingsVisible(newVisibilityState);
    if (selectedAlgorithm !== 'ultrafeed') {
      void updateCurrentUser({hideFrontpageFilterSettingsDesktop: !newVisibilityState})
    }
  }, [selectedAlgorithm, updateCurrentUser]);

  return {
    [`${platform}SettingsVisible`]: tabSettingsVisible,
    [`toggle${capitalize(platform)}SettingsVisible`]: toggleSettingsVisible
  } as PlatformSettingsVisibilityState<T>;
};

function getTabOrDefault(tabName: string | null, enabledTabs: TabRecord[], overrideDefaultTab?: string) {
  const defaultTab = overrideDefaultTab
    ?? enabledTabs.find(tab => tab.defaultTab)?.name
    ?? 'forum-classic';

  return enabledTabs.find(tab => tab.name === tabName)?.name ?? defaultTab;
}
 
function useSelectedTab(currentUser: UsersCurrent|null, enabledTabs: TabRecord[]): [selectedTab: string, setSelectedTab: (newTab: string) => void] {
  const updateCurrentUser = useUpdateCurrentUser();
  const [cookies, setCookie] = useCookiesWithConsent([SELECTED_FRONTPAGE_TAB_COOKIE]);
  const { captureEvent } = useTracking();

  const cookieTab = cookies[SELECTED_FRONTPAGE_TAB_COOKIE];
  const isReturningVisitor = useContext(IsReturningVisitorContext);

  let currentTab: string;

  if (!currentUser) {
    if (isReturningVisitor) {
      currentTab = getTabOrDefault(cookieTab, enabledTabs);
    } else {
      currentTab = 'forum-classic';
    }
  } else {
    // If the user has a selected tab that is not in the list of enabled tabs,
    // 1. first see if there's a cookie (representing a valid, enabled tab) to default to
    // 2. if not, fall back to the regular default logic
    currentTab = getTabOrDefault(
      currentUser.frontpageSelectedTab,
      enabledTabs,
      getTabOrDefault(cookieTab, enabledTabs)
    );
  }

  const [selectedTab, setSelectedTab] = useState<string>(currentTab);
  const updateSelectedTab = (newTab: string) => {
    captureEvent("postFeedSwitched", {
      previousTab: selectedTab,
      newTab,
    });

    setSelectedTab(newTab);
    setCookie(SELECTED_FRONTPAGE_TAB_COOKIE, newTab, { path: '/' });
    void updateCurrentUser({ frontpageSelectedTab: newTab });
  };

  return [selectedTab, updateSelectedTab];
};

function isTabEnabled(
  tab: PostFeedDetails,
  currentUser: UsersCurrent | null,
  query: Record<string, string>,
  hasContinueReading: boolean,
): boolean {
  if (tab.disabled) {
    return false;
  }

  const isUserLoggedIn = !!currentUser;
  const isAdminOrExperimental = userIsAdmin(currentUser) || query.experimentalTabs === 'true';
  const enabledForLoggedInUsers = !tab.adminOnly || isAdminOrExperimental;
  const enabledForLoggedOutUsers = !!tab.showToLoggedOut;

  const enabledForCurrentUser = (isUserLoggedIn && enabledForLoggedInUsers) || enabledForLoggedOutUsers;

  const activeFeedTabDisabled = (tab.name === 'ultrafeed' || tab.name === 'following') && !isUserLoggedIn;

  const hasBookmarks = currentUser?.hasAnyBookmarks ?? false;
  const activeBookmarkTabDisabled = tab.name === 'forum-bookmarks' && !hasBookmarks;

  const activeContinueReadingTabDisabled = tab.name === 'forum-continue-reading' && !hasContinueReading;

  return enabledForCurrentUser && !activeFeedTabDisabled && !activeBookmarkTabDisabled && !activeContinueReadingTabDisabled;
}

const defaultRecombeeConfig: RecombeeConfiguration = {
  rotationRate: 0.2,
  rotationTime: 24 * 30,
};

function useRecombeeSettings(currentUser: UsersCurrent|null, enabledTabs: TabRecord[], filterSettings: FilterSettings) {
  const [cookies, setCookie] = useCookiesWithConsent([RECOMBEE_SETTINGS_COOKIE]);
  const recombeeCookieSettings: RecombeeCookieSettings = cookies[RECOMBEE_SETTINGS_COOKIE] ?? [];
  const [storedActiveScenario, storedActiveScenarioConfig] = recombeeCookieSettings[0] ?? [];
  const currentScenarioConfig = storedActiveScenarioConfig ?? defaultRecombeeConfig;
  const scenarioConfigWithFilterSettings = { ...currentScenarioConfig, filterSettings };
  const [scenarioConfig, setScenarioConfig] = useState<RecombeeConfiguration>(scenarioConfigWithFilterSettings);
  const [selectedTab] = useSelectedTab(currentUser, enabledTabs);

  const updateScenarioConfig = (newScenarioConfig: RecombeeConfiguration) => {
    const newCookieValue: RecombeeCookieSettings = [...recombeeCookieSettings];
    newCookieValue[0][1] = newScenarioConfig;
    setCookie(RECOMBEE_SETTINGS_COOKIE, JSON.stringify(newCookieValue), { path: '/' });
    setScenarioConfig(newScenarioConfig);
  };

  useEffect(() => {
    if (recombeeCookieSettings.length === 0) {
      setCookie(RECOMBEE_SETTINGS_COOKIE, JSON.stringify([[selectedTab, defaultRecombeeConfig]]), { path: '/' });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isEqual(scenarioConfig.filterSettings, filterSettings)) {
      setScenarioConfig({ ...scenarioConfig, filterSettings });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterSettings]);

  return {
    scenarioConfig, updateScenarioConfig
  };
}

const PostsListControlButton = ({ platform, tooltip, onClick, children }: {
  platform: Platform,
  tooltip: string,
  onClick: () => void,
  children: React.ReactNode,
}) => {
  const isDesktop = platform === 'desktop';

  return <LWTooltip
    title={tooltip}
    placement="top-end"
    distance={8}
    hideOnTouchScreens
    className={isDesktop ? "max-md:hidden" : "md:hidden"}
  >
    <button
      type="button"
      aria-label={tooltip}
      onClick={onClick}
      className={classNames(
        "relative flex cursor-pointer rounded-sm border border-grey-alpha/7 p-[5.5px] text-grey-600 opacity-80 hover:text-grey-1000 hover:opacity-100",
        isDesktop ? "bg-panel-banner-ad-translucent" : "bg-panel-default max-sm:p-[4.5px]",
      )}
    >
      {children}
    </button>
  </LWTooltip>;
}

const settingsButtonTooltip = "Filter Settings";

const FrontpageSettingsButton = ({
  changeShowTagFilterSettingsDesktop,
  toggleMobileSettingsVisible,
  mobileSettingsVisible,
  filterSettings,
}: {
  changeShowTagFilterSettingsDesktop: () => void;
  toggleMobileSettingsVisible: (newVisibilityState: boolean) => void;
  mobileSettingsVisible: boolean;
  filterSettings: FilterSettings;
}) => {
  const { captureEvent } = useTracking();
  const icon = <ForumIcon icon="Settings" className="[--icon-size:18px]" />;

  return <>
    <PostsListControlButton platform="desktop" tooltip={settingsButtonTooltip} onClick={changeShowTagFilterSettingsDesktop}>
      {icon}
    </PostsListControlButton>
    <PostsListControlButton
      platform="mobile"
      tooltip={settingsButtonTooltip}
      onClick={() => {
        toggleMobileSettingsVisible(!mobileSettingsVisible);
        captureEvent("filterSettingsClicked", {
          settingsVisible: !mobileSettingsVisible,
          settings: filterSettings,
          pageSectionContext: "latestPosts",
          mobile: true
        });
      }}
    >
      {icon}
    </PostsListControlButton>
  </>;
}

const PostsListDebugButton = ({ active, customized, onClick }: {
  active: boolean,
  customized: boolean,
  onClick: () => void,
}) => {
  const tooltip = customized ? "Scoring debug (ranking settings customized)" : "Scoring debug";
  const icon = <>
    <ForumIcon icon="Insights" className={classNames("[--icon-size:18px]", active && "text-primary-main")} />
    {customized && <span className="absolute -top-1 -right-1 size-[9px] rounded-full bg-primary-main" />}
  </>;

  return <>
    <PostsListControlButton platform="desktop" tooltip={tooltip} onClick={onClick}>
      {icon}
    </PostsListControlButton>
    <PostsListControlButton platform="mobile" tooltip={tooltip} onClick={onClick}>
      {icon}
    </PostsListControlButton>
  </>;
}

const useHasContinueReadingTab = (currentUser: UsersCurrent|null) => {
  if (currentUser) {
    return currentUser.hasContinueReading;
  } else {
    return true;
  }
}

const LWHomePosts = ({ children, }: {
  children: React.ReactNode,
}) => {
  const { forumType } = useForumType();
  const { captureEvent } = useTracking();

  const currentUser = useCurrentUser();
  const { query } = useLocation();
  const now = useCurrentTime();
  const hasContinueReading = useHasContinueReadingTab(currentUser);

  const availableTabs: PostFeedDetails[] = homepagePostFeedsSetting.get(forumType)
  const enabledTabs = availableTabs.filter(tab => isTabEnabled(tab, currentUser, query, hasContinueReading ?? false));

  const [selectedTab, setSelectedTab] = useSelectedTab(currentUser, enabledTabs);
  const selectedTabSettings = availableTabs.find(t=>t.name===selectedTab)!;

  
  // While hiding desktop settings is stateful over time, on mobile the filter settings always start out hidden
  const { filterSettings, suggestedTagsQueryRef, setPersonalBlogFilter, setTagFilter, removeTagFilter } = useFilterSettings();
  const { desktopSettingsVisible, toggleDesktopSettingsVisible } = useDefaultSettingsVisibility(currentUser, 'desktop', selectedTab);
  const { mobileSettingsVisible, toggleMobileSettingsVisible } = useDefaultSettingsVisibility(currentUser, 'mobile', selectedTab);
  
  const { scenarioConfig, updateScenarioConfig } = useRecombeeSettings(currentUser, enabledTabs, filterSettings);
  const { settings: ultraFeedSettings, updateSettings: updateUltraFeedSettings, truncationMaps } = useUltraFeedSettings();

  const [postsListDebugVisible, setPostsListDebugVisible] = useState(false);
  const scoringDefaults = getFrontpageScoringDefaults(!!currentUser);
  const { options: postsListDebugOptions, setOptions: setPostsListDebugOptions } = usePostsListDebugOptions(scoringDefaults);
  const showPostsListDebugButton = (userIsAdmin(currentUser) || query.postsListDebug === '1')
    && postsListDebugTabs.includes(selectedTab);
  const postsListDebugActive = showPostsListDebugButton && postsListDebugVisible;
  const scoringOverrides = useMemo(
    () => showPostsListDebugButton
      ? getDebugScoringOverrides(postsListDebugOptions.scenario, postsListDebugOptions.paramOverrides)
      : undefined,
    [showPostsListDebugButton, postsListDebugOptions],
  );
  const postsListDebugSettings = useMemo(
    () => postsListDebugActive
      ? { filterSettings, scenario: postsListDebugOptions.scenario, scoringOverrides: { ...scoringDefaults, ...scoringOverrides } }
      : null,
    [postsListDebugActive, filterSettings, postsListDebugOptions.scenario, scoringDefaults, scoringOverrides],
  );

  const changeShowTagFilterSettingsDesktop = () => {
    toggleDesktopSettingsVisible(!desktopSettingsVisible);
    
    captureEvent("filterSettingsClicked", {
      settings: filterSettings,
      filterSettingsVisible: desktopSettingsVisible,
      pageSectionContext: "HomePosts",
    })
  };


  /* Intended behavior for filter settings button visibility:
  - DESKTOP
  -- logged-out: no (default open)
  -- logged-in: yes (default closed)

  - MOBILE
  -- logged-out: yes (default closed)
  -- logged-in: yes (default closed)
  */


  const showInlineTabSettingsButton = (
    selectedTab === 'forum-classic' ||
    selectedTab === 'ultrafeed' ||
    selectedTab === 'following' ||
    selectedTab === 'recombee-hybrid' ||
    (userIsAdmin(currentUser) && selectedTab.includes('recombee'))
  );

  const inlineTabSettingsButton = <FrontpageSettingsButton
    changeShowTagFilterSettingsDesktop={changeShowTagFilterSettingsDesktop}
    toggleMobileSettingsVisible={toggleMobileSettingsVisible}
    mobileSettingsVisible={mobileSettingsVisible}
    filterSettings={filterSettings}
  />;

  const settingsPotentiallyVisible = desktopSettingsVisible || mobileSettingsVisible;
  const [settingsHaveBeenVisible, setSettingsHaveBeenVisible] = useState(settingsPotentiallyVisible);
  if (settingsPotentiallyVisible && !settingsHaveBeenVisible) {
    setSettingsHaveBeenVisible(true);
  }
  const settingsVisibleClassName = classNames(
    !desktopSettingsVisible && "md:hidden",
    !mobileSettingsVisible && "max-md:hidden",
  );

  // TODO: Make this also work for logged out users
  const currentFilterSettings = currentUser?.frontpageFilterSettings
  const hasSetAnyFilters = currentFilterSettings === undefined ? false : true;

  const filterSettingsElement = (
    <AnalyticsContext pageSectionContext="tagFilterSettings">
      <div className={classNames(
        "grid grid-rows-[0fr] motion-reduce:transition-none",
        // Expand before fading in; fade out before collapsing.
        "transition-[grid-template-rows] delay-120 duration-180",
        desktopSettingsVisible && "md:grid-rows-[1fr] md:delay-0",
        mobileSettingsVisible && "max-md:grid-rows-[1fr] max-md:delay-0",
      )}>
        <div className={classNames(
          "invisible min-h-0 overflow-hidden opacity-0 [transition:opacity_120ms_ease,visibility_0ms_linear_120ms] motion-reduce:transition-none",
          desktopSettingsVisible && "md:visible md:opacity-100 md:delay-[180ms,0ms]",
          mobileSettingsVisible && "max-md:visible max-md:opacity-100 max-md:delay-[180ms,0ms]",
        )}>
          {settingsHaveBeenVisible && <TagFilterSettings
            filterSettings={filterSettings}
            suggestedTagsQueryRef={suggestedTagsQueryRef}
            setPersonalBlogFilter={setPersonalBlogFilter}
            setTagFilter={setTagFilter}
            removeTagFilter={removeTagFilter}
            flexWrapEndGrow={false}
          />}
          {selectedTab === 'recombee-hybrid' && hasSetAnyFilters && <div className="my-2.5 ml-[3px] text-slightly-dim2">
            In the Enriched tab, filters apply only to "Recent" posts, not "Recommended" posts.
          </div>}
        </div>
      </div>
    </AnalyticsContext>
  );


  const recombeeSettingsElement = <>
    {settingsPotentiallyVisible && <div className={settingsVisibleClassName}>
      {userIsAdmin(currentUser) && <RecombeePostsListSettings settings={scenarioConfig} updateSettings={updateScenarioConfig} />}
    </div>}
  </>;

  const ultraFeedSettingsElement = (
    <>
      {settingsPotentiallyVisible && <div className={classNames("mt-4", settingsVisibleClassName)}>
        <UltraFeedSettings
          settings={ultraFeedSettings}
          updateSettings={updateUltraFeedSettings}
          onClose={() => toggleDesktopSettingsVisible(false)}
          truncationMaps={truncationMaps}
        />
      </div>}
    </>
  );

  const ultraFeedFollowingSettingsElement = (
    <>
      {settingsPotentiallyVisible && <div className={classNames("mt-4", settingsVisibleClassName)}>
        <UltraFeedFollowingSettings
          settings={ultraFeedSettings}
          updateSettings={updateUltraFeedSettings}
          onClose={() => toggleDesktopSettingsVisible(false)}
        />
      </div>}
    </>
  );

  const postsListDebugSettingsElement = postsListDebugActive && settingsPotentiallyVisible && <div className={settingsVisibleClassName}>
    <PostsListDebugSettings defaults={scoringDefaults} options={postsListDebugOptions} onChange={setPostsListDebugOptions} />
  </div>;

  let settings = null;
  if (selectedTab === 'forum-classic') { 
    settings = filterSettingsElement;
  } else if (selectedTab === 'recombee-hybrid') {
    settings = filterSettingsElement;
  } else if (selectedTab === 'ultrafeed') {
    settings = ultraFeedSettingsElement;
  } else if (selectedTab === 'following') {
    settings = ultraFeedFollowingSettingsElement;
  } else if (selectedTab.includes('recombee')) {
    settings = recombeeSettingsElement;
  }

  const dateCutoff = moment(now).subtract(frontpageDaysAgoCutoffSetting.get(forumType)*24, 'hours').startOf('hour').toISOString();

  const recentPostsTerms: PostsViewTerms = {
    filterSettings,
    after: dateCutoff,
    view: "magic",
    forum: true,
    limit: defaultLimit
  };

  return (
    // TODO: do we need capturePostItemOnMount here?
    <AnalyticsInViewTracker
      eventProps={{inViewType: "postsFeed"}}
      observerProps={{threshold:[0, 0.5, 1]}}
    >
    <AnalyticsContext pageSectionContext="postsFeed">
      <SingleColumnSection>
        <div className="mb-2 flex items-center justify-between">
          <div className="mr-2.5 min-w-0">
            <TabPicker 
              sortedTabs={enabledTabs} 
              defaultTab={selectedTab} 
              onTabSelectionUpdate={setSelectedTab}
              showDescriptionOnHover
            />
          </div>
          <div className="flex items-center gap-2">
            {showPostsListDebugButton && <PostsListDebugButton
              active={postsListDebugVisible}
              customized={hasCustomDebugOptions(postsListDebugOptions)}
              onClick={() => setPostsListDebugVisible(!postsListDebugVisible)}
            />}
            {showInlineTabSettingsButton && inlineTabSettingsButton}
          </div>
        </div>
        {settings}
        {postsListDebugSettingsElement}
        <PostsListDebugContext.Provider value={postsListDebugSettings}>
        <SuspenseWrapper name="LWHomePostsInner">
            {/* Allow hiding posts from the front page*/}
            <AllowHidingFrontPagePostsContext.Provider value={true}>
              {/* LATEST POSTS (Hacker News Algorithm) */}
              {/* Frustratingly, the AnalyticsContext update doesn't update upon switching tab so it's necessary to have a wrapper around each section individually, could be investigated further */}
              {(selectedTab === 'forum-classic') && <AnalyticsContext feedType={selectedTab}>
                <HomePostsList algorithm={'forum-classic'} settings={{ filterSettings, scoringOverrides }}>
                  <Link to={"/allPosts"}>{advancedSortingText}</Link>
                </HomePostsList>
              </AnalyticsContext>}
              
              {/* ENRICHED LATEST POSTS */}
              {selectedTab === 'recombee-hybrid' && <AnalyticsContext feedType={selectedTab}>
                <HomePostsList 
                  algorithm={'recombee-hybrid'} 
                  settings={{
                    ...scenarioConfig,
                    hybridScenarios: {
                      fixed: 'forum-classic', 
                      configurable: 'recombee-lesswrong-custom'
                    },
                    scoringOverrides,
                  }} 
                />
              </AnalyticsContext>}

              {/* JUST RECOMMENDATIONS */}
              {selectedTab === 'recombee-lesswrong-custom' && <AnalyticsContext feedType={selectedTab}>
                <HomePostsList algorithm={'recombee-lesswrong-custom'} settings={scenarioConfig} />
              </AnalyticsContext>}

              {/* BOOKMARKS */}
              {(selectedTab === 'forum-bookmarks') && <AnalyticsContext feedType={selectedTab}>
                <BookmarksList showMessageIfEmpty={true} limit={13} />
              </AnalyticsContext>}
              
              {/* CONTINUE READING */}
              {(selectedTab === 'forum-continue-reading') && hasContinueReading && <AnalyticsContext feedType={selectedTab}>
                <ContinueReadingTab/>
              </AnalyticsContext>}

              {/* FEED */}
              {(selectedTab === 'ultrafeed') && <ErrorBoundary fallback={<UltraFeedErrorFallback />}>
                <UltraFeedWrappers
                  feedType="ultraFeed"
                  incognitoMode={ultraFeedSettings.resolverSettings.incognitoMode}
                >
                  <UltraFeedMainFeed
                    settings={ultraFeedSettings}
                    fetchPolicy="cache-first"
                    firstPageSize={15}
                    pageSize={30}
                  />
                </UltraFeedWrappers>
              </ErrorBoundary>}

              {/* FOLLOWING */}
              {(selectedTab === 'following') && <ErrorBoundary fallback={<UltraFeedErrorFallback />}>
                <div className="-mt-2 flex items-center justify-end">
                  <SubscribedHideReadCheckbox
                    checked={ultraFeedSettings?.resolverSettings?.subscriptionsFeedSettings?.hideRead ?? false}
                    onChange={(checked) => updateUltraFeedSettings({
                      resolverSettings: {
                        ...ultraFeedSettings.resolverSettings,
                        subscriptionsFeedSettings: {
                          ...ultraFeedSettings.resolverSettings.subscriptionsFeedSettings,
                          hideRead: checked,
                        },
                      },
                    })}
                  />
                </div>
                <UltraFeedWrappers
                  feedType="following"
                  incognitoMode={ultraFeedSettings.resolverSettings.incognitoMode}
                >
                  <UltraFeedSubscriptionsFeed embedded={true} settings={ultraFeedSettings} showHideReadToggle={false} />
                </UltraFeedWrappers>
              </ErrorBoundary>}

              {/* CHRONOLIGCAL FEED */}
              {(selectedTab === 'forum-chronological') && <AnalyticsContext feedType={selectedTab}>
                <PostsList2 
                  terms={{...recentPostsTerms, view: "new"}} 
                  alwaysShowLoadMore 
                  animateLoadMore
                  hideHiddenFrontPagePosts
                >
                  <Link to={"/allPosts"}>{advancedSortingText}</Link>
                </PostsList2> 
              </AnalyticsContext>}

            </AllowHidingFrontPagePostsContext.Provider>
        </SuspenseWrapper>
        </PostsListDebugContext.Provider>
        
        {!selectedTabSettings.isInfiniteScroll && <>
          {children}
        </>}
      </SingleColumnSection>
    </AnalyticsContext>
    </AnalyticsInViewTracker>
  )
}

function ContinueReadingTab() {
  const { continueReading } = useContinueReading();
  return <ContinueReadingList continueReading={continueReading} limit={6} shuffle />
}

export default registerComponent("LWHomePosts", LWHomePosts, {
  areEqual: "auto",
});
