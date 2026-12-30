import { useForumType } from '@/components/hooks/useForumType';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import Transition from 'react-transition-group/Transition';
import { useCurrentUser } from '../common/withUser';
import type { ObservableQuery } from '@apollo/client';
import { randomId } from '../../lib/random';
import RenderNearViewport from '../common/RenderNearViewport';
import { UltraFeedObserverProvider } from './UltraFeedObserver';
import { OverflowNavObserverProvider } from './OverflowNavObserverContext';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';
import UltraFeedHeader from './UltraFeedHeader';
import SingleColumnSection from "../common/SingleColumnSection";
import Loading from "../vulcan-core/Loading";
import SettingsButton from "../icons/SettingsButton";
import InfoButton from "../icons/InfoButton";
import UltraFeedSettings from "./UltraFeedSettings";
import UltraFeedInfo from "./UltraFeedInfo";
import UltraFeedFollowingSettings from './UltraFeedFollowingSettings';
import ForumIcon from '../common/ForumIcon';
import UltraFeedQuickTakeDialog from './UltraFeedQuickTakeDialog';
import { useDialog } from '../common/withDialog';
import { ultraFeedEnabledSetting } from '@/lib/instanceSettings';
import { useUltraFeedSettings } from '../hooks/useUltraFeedSettings';
import type { UltraFeedSettingsType, TruncationLevel } from './ultraFeedSettingsTypes';
import AnalyticsInViewTracker from '../common/AnalyticsInViewTracker';
import UltraFeedSubscriptionsFeed from './UltraFeedSubscriptionsFeed';
import UltraFeedMainFeed from './UltraFeedMainFeed';
import { UltraFeedContextProvider } from './UltraFeedContextProvider';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { ULTRA_FEED_ACTIVE_TAB_COOKIE } from '../../lib/cookies/cookies';
import { FeedType } from './ultraFeedTypes';
import ErrorBoundary from '../common/ErrorBoundary';
import UltraFeedErrorFallback from './UltraFeedErrorFallback';

const FEED_MIN_HEIGHT = 1500;

const UltraFeedContent = ({
  settings,
  updateSettings,
  truncationMaps,
  settingsVisible,
  onCloseSettings,
  infoVisible,
  useExternalContainer,
  activeTab,
}: {
  settings: UltraFeedSettingsType,
  updateSettings: (newSettings: Partial<UltraFeedSettingsType>) => void,
  truncationMaps: { commentMap: Record<TruncationLevel, number>, postMap: Record<TruncationLevel, number> },
  alwaysShow?: boolean
  settingsVisible?: boolean
  onCloseSettings?: () => void
  infoVisible?: boolean
  useExternalContainer?: boolean
  activeTab: FeedType
}) => {
  const currentUser = useCurrentUser();

  const { openDialog } = useDialog();
  const { captureEvent } = useTracking();
  const [sessionId] = useState<string>(randomId);
  const refetchForYouRef = useRef<null | ObservableQuery['refetch']>(null);
  const refetchFollowingRef = useRef<null | (() => void)>(null);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const forYouWrapperRef = useRef<HTMLDivElement | null>(null);
  const followingWrapperRef = useRef<HTMLDivElement | null>(null);
  const debugWrapperRef = useRef<HTMLDivElement | null>(null);
  const settingsRevealRef = useRef<HTMLDivElement>(null);
  const [settingsTab, setSettingsTab] = useState(activeTab);
  const [hasRenderedForYou, setHasRenderedForYou] = useState(activeTab === 'ultraFeed');
  const [hasRenderedFollowing, setHasRenderedFollowing] = useState(activeTab === 'following');
  const [hasRenderedDebug, setHasRenderedDebug] = useState(activeTab === 'debug');
  const [isTransitioning, setIsTransitioning] = useState(false);

  useLayoutEffect(() => {
    // Keep the outgoing settings panel intact when a tab switch closes it.
    if (settingsVisible) setSettingsTab(activeTab);
  }, [activeTab, settingsVisible]);

  const handleOpenQuickTakeDialog = () => {
    captureEvent("ultraFeedComposerQuickTakeDialogOpened");
    openDialog({
      name: "UltraFeedQuickTakeDialog",
      contents: ({onClose}) => <UltraFeedQuickTakeDialog onClose={onClose} currentUser={currentUser} />
    });
  };

  // When switching to a tab for the first time, mark it as mounted
  useEffect(() => {
    if (activeTab === 'following' && !hasRenderedFollowing) {
      setHasRenderedFollowing(true);
    }
    if (activeTab === 'ultraFeed' && !hasRenderedForYou) {
      setHasRenderedForYou(true);
    }
    if (activeTab === 'debug' && !hasRenderedDebug) {
      setHasRenderedDebug(true);
    }
  }, [activeTab, hasRenderedFollowing, hasRenderedForYou, hasRenderedDebug]);

  useEffect(() => {
    setIsTransitioning(true);
    const timer = setTimeout(() => {
      setIsTransitioning(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [activeTab]);

  const { resolverSettings } = settings;

  return (
    <AnalyticsContext pageSectionContext="ultraFeed" ultraFeedContext={{ feedSessionId: sessionId }}>
      <AnalyticsInViewTracker eventProps={{inViewType: "ultraFeed"}}>
      <div ref={feedContainerRef}>
        <UltraFeedObserverProvider incognitoMode={resolverSettings.incognitoMode}>
        <OverflowNavObserverProvider>
            <Transition
              nodeRef={settingsRevealRef}
              in={!!settingsVisible}
              timeout={300}
              mountOnEnter
              unmountOnExit
              onEnter={() => {
                // Establish the collapsed layout before animating newly mounted settings.
                settingsRevealRef.current?.getBoundingClientRect();
              }}
            >
              {state => <div
                ref={settingsRevealRef}
                className={classNames(
                  "grid transition-[grid-template-rows] duration-180 motion-reduce:transition-none",
                  (state === 'entering' || state === 'entered') ? "grid-rows-[1fr] delay-0" : "grid-rows-[0fr] delay-120",
                )}
                inert={!settingsVisible}
              >
                <div className={classNames(
                  "min-h-0 overflow-hidden transition-[opacity,visibility] duration-[120ms,0ms] ease-[ease,linear] motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease]",
                  (state === 'entering' || state === 'entered') ? "visible opacity-100 delay-[180ms,0ms]" : "invisible opacity-0 delay-[0ms,120ms] motion-reduce:delay-0",
                )}>
                  <div className={useExternalContainer ? "mt-4 mb-8" : "mb-4"}>
                    {settingsTab === 'following' ? (
                      <UltraFeedFollowingSettings
                        settings={settings}
                        updateSettings={updateSettings}
                        onClose={() => onCloseSettings?.()}
                      />
                    ) : (
                      <UltraFeedSettings
                        settings={settings}
                        updateSettings={updateSettings}
                        onClose={() => onCloseSettings?.()}
                        truncationMaps={truncationMaps}
                      />
                    )}
                  </div>
                </div>
              </div>}
            </Transition>

            {infoVisible && activeTab === 'ultraFeed' && (
              <div className={useExternalContainer ? "mt-4 mb-8" : "mb-4"}>
                <UltraFeedInfo />
              </div>
            )}
            
            <div className="relative w-full" style={isTransitioning ? { minHeight: FEED_MIN_HEIGHT } : undefined}>
              {hasRenderedForYou && (
                <div
                  ref={forYouWrapperRef}
                  style={activeTab === 'ultraFeed' ? undefined : { position: 'absolute', inset: 0, visibility: 'hidden', pointerEvents: 'none' }}
                >
                  <UltraFeedMainFeed
                    settings={settings}
                    sessionId={sessionId}
                    refetchRef={refetchForYouRef}
                    fetchPolicy="cache-first"
                    loadMoreDistanceProp={1000}
                    firstPageSize={15}
                    pageSize={30}
                    isActive={activeTab === 'ultraFeed'}
                  />
                </div>
              )}
              {hasRenderedFollowing && (
                <div
                  ref={followingWrapperRef}
                  style={activeTab === 'following' ? undefined : { position: 'absolute', inset: 0, visibility: 'hidden', pointerEvents: 'none' }}
                >
                  <UltraFeedContextProvider feedType="following">
                    <UltraFeedSubscriptionsFeed 
                      embedded={true} 
                      refetchRef={refetchFollowingRef}
                      settings={settings}
                      updateSettings={updateSettings}
                      showHideReadToggle={false}
                      isActive={activeTab === 'following'}
                    />
                  </UltraFeedContextProvider>
                </div>
              )}
              {hasRenderedDebug && (
                <div
                  ref={debugWrapperRef}
                  style={activeTab === 'debug' ? undefined : { position: 'absolute', inset: 0, visibility: 'hidden', pointerEvents: 'none' }}
                >
                  <UltraFeedMainFeed
                    settings={settings}
                    sessionId={sessionId}
                    fetchPolicy="cache-first"
                    firstPageSize={15}
                    pageSize={15}
                    isActive={activeTab === 'debug'}
                    debugMode
                    feedType="debug"
                  />
                </div>
              )}
            </div>
        </OverflowNavObserverProvider>
        </UltraFeedObserverProvider>
        
        {userIsAdminOrMod(currentUser) && (
          <div className="hidden max-md:fixed max-md:right-[18px] max-md:bottom-[18px] max-md:z-intercom-button max-md:flex max-md:size-[42px] max-md:cursor-pointer max-md:items-center max-md:justify-center max-md:rounded-[8px] max-md:bg-primary-main max-md:text-always-white max-md:shadow-default max-md:hover:bg-primary-dark max-md:active:scale-95" onClick={handleOpenQuickTakeDialog}>
            <ForumIcon icon="Plus" className="[--icon-size:24px]" />
          </div>
        )}
      </div>
      </AnalyticsInViewTracker>
    </AnalyticsContext>
  );
};

const UltraFeed = ({
  alwaysShow = false,
  hideTitle = false,
  settingsVisible,
  onSettingsToggle,
}: {
  alwaysShow?: boolean
  hideTitle?: boolean
  settingsVisible?: boolean
  onSettingsToggle?: () => void
}) => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const [cookies, setCookie] = useCookiesWithConsent([ULTRA_FEED_ACTIVE_TAB_COOKIE]);
  const [internalSettingsVisible, setInternalSettingsVisible] = useState(false);
  const [internalInfoVisible, setInternalInfoVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<FeedType>(() => {
    const savedTab = cookies[ULTRA_FEED_ACTIVE_TAB_COOKIE];
    return savedTab === 'following' || savedTab === 'debug' ? savedTab : 'ultraFeed';
  });
  const { captureEvent } = useTracking();
  const { settings, updateSettings, truncationMaps } = useUltraFeedSettings();
  const debugTabVisible = settings.resolverSettings.enableDebug && userIsAdminOrMod(currentUser);

  useEffect(() => {
    if (activeTab === 'debug' && !debugTabVisible) {
      setActiveTab('ultraFeed');
      setCookie(ULTRA_FEED_ACTIVE_TAB_COOKIE, 'ultraFeed', { path: '/' });
    }
  }, [activeTab, debugTabVisible, setCookie]);

  const handleTabChange = (tab: FeedType) => {
    setActiveTab(tab);
    setCookie(ULTRA_FEED_ACTIVE_TAB_COOKIE, tab, { path: '/' });
    // Close settings and info panels when switching to Following tab
    if (tab === 'following') {
      if (internalInfoVisible) {
        setInternalInfoVisible(false);
      }
      if (internalSettingsVisible) {
        setInternalSettingsVisible(false);
      }
    }
    captureEvent("ultraFeedTabChanged", { tab });
  };

  if (!ultraFeedEnabledSetting.get(forumType)) {
    return (
      <SingleColumnSection>
        <div className="p-10 text-center type-body1 text-dim">
          The New Feed is currently disabled.
        </div>
      </SingleColumnSection>
    );
  }

  const isControlled = onSettingsToggle !== undefined;
  const actualSettingsVisible = isControlled ? settingsVisible : internalSettingsVisible;

  const toggleSettings = (e: React.MouseEvent) => {
    e.stopPropagation();
    captureEvent("ultraFeedSettingsToggled", { open: !actualSettingsVisible });
    if (isControlled) {
      onSettingsToggle?.();
    } else {
      setInternalSettingsVisible(!internalSettingsVisible);
      if (!internalSettingsVisible && internalInfoVisible) {
        setInternalInfoVisible(false);
      }
    }
  };

  const toggleInfo = (e: React.MouseEvent) => {
    e.stopPropagation();
    captureEvent("ultraFeedInfoToggled", { open: !internalInfoVisible });
    setInternalInfoVisible(!internalInfoVisible);
    // Close settings when opening info
    if (!internalInfoVisible && internalSettingsVisible) {
      setInternalSettingsVisible(false);
    }
  };


  return (
    <>
      <SingleColumnSection>
        <UltraFeedHeader
          hideTitle={hideTitle}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          settingsButton={!isControlled && activeTab !== 'following' ? (
            <div className="flex items-center">
              {activeTab === 'ultraFeed' && <InfoButton onClick={toggleInfo} isActive={internalInfoVisible} tooltip="What is the For You feed?" />}
              <SettingsButton showIcon={true} onClick={toggleSettings} />
            </div>
          ) : undefined}
          feedSettings={settings}
          updateFeedSettings={updateSettings}
        />
        <ErrorBoundary fallback={<UltraFeedErrorFallback message="The feed couldn't load. Try reloading the page." />}>
          <RenderNearViewport fallback={<Loading/>}>
            <UltraFeedContent 
              settings={settings}
              updateSettings={updateSettings}
              truncationMaps={truncationMaps}
              alwaysShow={alwaysShow}
              settingsVisible={actualSettingsVisible}
              onCloseSettings={isControlled ? onSettingsToggle : () => setInternalSettingsVisible(false)}
              infoVisible={internalInfoVisible}
              useExternalContainer={isControlled}
              activeTab={activeTab}
            />
          </RenderNearViewport>
        </ErrorBoundary>
      </SingleColumnSection>
    </>
  );
};

export default UltraFeed;

 
