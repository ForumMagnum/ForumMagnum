import React, { useCallback, useState, useRef } from 'react';
import { useCurrentUser } from '../common/withUser';
import SingleColumnSection from '../common/SingleColumnSection';
import SectionTitle from '../common/SectionTitle';
import { MixedTypeFeed } from '../common/MixedTypeFeed';
import { UltraFeedSubscriptionsQuery } from '../common/feeds/feedQueries';
import { createUltraFeedRenderers } from './renderers/createUltraFeedRenderers';
import { UltraFeedSettingsType } from './ultraFeedSettingsTypes';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import SuggestedFeedSubscriptions from '../subscriptions/SuggestedFeedSubscriptions';
import { getFeedScrollTargetTop } from './ultraFeedHelpers';

const FEED_MIN_HEIGHT = 1500;

interface UltraFeedSubscriptionsFeedProps {
  embedded?: boolean;
  refetchRef?: React.MutableRefObject<null | (() => void)>;
  settings: UltraFeedSettingsType;
  updateSettings?: (newSettings: Partial<UltraFeedSettingsType>) => void;
  showHideReadToggle?: boolean;
  isActive?: boolean;
}

const UltraFeedSubscriptionsFeed = ({ embedded = false, refetchRef, settings, updateSettings, showHideReadToggle = true, isActive = true }: UltraFeedSubscriptionsFeedProps) => {
  const currentUser = useCurrentUser();
  const [isLoading, setIsLoading] = useState(true);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
    
  const handleLoadingStateChange = useCallback((results: Array<{type: string, [key: string]: unknown}>, loading: boolean) => {
    setIsLoading(loading);
    if (!loading && isTransitioning) {
      // Remove min-height after content loads
      setTimeout(() => {
        setIsTransitioning(false);
      }, 100);
    }
  }, [isTransitioning]);

  if (!currentUser) {
    return (
      <SingleColumnSection>
        <SuggestedFeedSubscriptions enableDismissButton={false} />
      </SingleColumnSection>
    );
  }

  const { feedCommentThread, feedPost, feedSubscriptionSuggestions, feedMarker } = createUltraFeedRenderers({ settings });

  const hideRead = settings?.resolverSettings?.subscriptionsFeedSettings?.hideRead ?? false;
  const handleToggleHideRead = (checked: boolean) => {
    if (!updateSettings) return;
    
    // Set transitioning state before update
    setIsTransitioning(true);
    
    updateSettings({
      resolverSettings: {
        ...settings.resolverSettings,
        subscriptionsFeedSettings: {
          ...settings.resolverSettings.subscriptionsFeedSettings,
          hideRead: checked,
        },
      },
    });
  };

  const handleReturnToTop = () => {
    const targetTop = getFeedScrollTargetTop(feedContainerRef.current);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  const content = <div 
    ref={feedContainerRef}
    style={isTransitioning ? { minHeight: FEED_MIN_HEIGHT } : undefined}
  >
    {showHideReadToggle && (
      <div className="mt-4 flex items-center justify-end">
        <div className="flex items-center text-grey-600">
          <Checkbox
            className="p-1 text-grey-500"
            checked={hideRead}
            onChange={(e) => handleToggleHideRead(e.target.checked)}
          />
          <span className="cursor-pointer text-[1.15rem] text-nowrap"> Hide Read </span>
        </div>
      </div>
    )}
    <MixedTypeFeed
      query={UltraFeedSubscriptionsQuery}
      variables={{ 
        settings: { subscriptionsFeedSettings: { hideRead } },
      }}
      firstPageSize={20}
      pageSize={30}
      fetchPolicy="network-only"
      refetchRef={refetchRef}
      onLoadingStateChange={handleLoadingStateChange}
      pausePagination={!isActive}
      renderers={{
        feedCommentThread,
        feedPost,
        feedSubscriptionSuggestions,
        feedMarker,
      }}
    />
    {!isLoading && <>
      <SuggestedFeedSubscriptions enableDismissButton={false} />
      <div className="mt-4 flex justify-center px-0 py-4">
        <a className="cursor-pointer text-[14px] text-primary-main hover:opacity-80" onClick={handleReturnToTop}>
          Return to top of feed
        </a>
      </div>
    </>}
  </div>

  if (embedded) return content;

  return (
    <SingleColumnSection>
      <SectionTitle title="Following" />
      {content}
    </SingleColumnSection>
  );
};

export default UltraFeedSubscriptionsFeed;

