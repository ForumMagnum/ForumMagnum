import React, { useCallback } from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import HideReadToggleIcon from './HideReadToggleIcon';
import { UltraFeedSettingsType } from './ultraFeedSettingsTypes';
import { useTracking } from '@/lib/analyticsEvents';
import { FeedType } from './ultraFeedTypes';
import TabButton from '../common/TabButton';
import { useCurrentUser } from '../common/withUser';
import { userIsAdminOrMod } from '@/lib/vulcan-users/permissions';

export type UltraFeedHeaderProps = {
  title?: string;
  hideTitle?: boolean;
  activeTab: FeedType;
  onTabChange: (tab: FeedType) => void;
  settingsButton?: React.ReactNode;
  titleHref?: string;
  feedSettings?: UltraFeedSettingsType;
  updateFeedSettings?: (settings: Partial<UltraFeedSettingsType>) => void;
};

const UltraFeedHeader = ({
  title = 'Your Feed',
  hideTitle,
  activeTab,
  onTabChange,
  settingsButton,
  titleHref,
  feedSettings,
  updateFeedSettings,
}: UltraFeedHeaderProps) => {
  const { captureEvent } = useTracking();
  const currentUser = useCurrentUser();
  const debugTabVisible = !!feedSettings?.resolverSettings.enableDebug && userIsAdminOrMod(currentUser);

  const handleHideReadToggle = useCallback((checked: boolean) => {
    if (updateFeedSettings && feedSettings) {
      updateFeedSettings({
        resolverSettings: {
          ...feedSettings.resolverSettings,
          subscriptionsFeedSettings: {
            ...feedSettings.resolverSettings.subscriptionsFeedSettings,
            hideRead: checked
          }
        }
      });
      captureEvent('ultraFeedHideReadToggled', { hideRead: checked });
    }
  }, [feedSettings, updateFeedSettings, captureEvent]);
  
  const hideReadCheckboxVisible = !!(activeTab === 'following' && feedSettings && updateFeedSettings);
  const hideRead = feedSettings?.resolverSettings?.subscriptionsFeedSettings?.hideRead ?? false;

  return (
    <div className="flex items-center gap-y-2 overflow-visible pb-2 max-md:flex-wrap">
      {hideTitle && <div className="min-w-0 flex-1" />}
      {!hideTitle && <div className="min-w-0 flex-1 font-header text-[2.3rem] whitespace-nowrap max-md:flex-[1_1_100%]">
        {titleHref ? <Link to={titleHref}>{title}</Link> : title}
        </div>}
      <div className="contents min-w-0 flex-auto max-md:flex max-md:flex-[1_1_100%] max-md:items-center">
        <div className="flex min-w-0 flex-auto flex-nowrap justify-center gap-2 max-md:flex-wrap max-md:justify-start">
          <TabButton
            label="For You"
            isActive={activeTab === 'ultraFeed'}
            onClick={() => onTabChange('ultraFeed')}
            showTooltip={false}
          />
          <TabButton
            label="Following"
            isActive={activeTab === 'following'}
            onClick={() => onTabChange('following')}
            showTooltip={false}
          />
          {debugTabVisible && (
            <TabButton
              label="Debug"
              isActive={activeTab === 'debug'}
              onClick={() => onTabChange('debug')}
              showTooltip={false}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 justify-end max-md:ml-auto max-md:flex-none">
          <div className="flex flex-none items-center gap-2">
            <HideReadToggleIcon
              checked={hideRead}
              onChange={handleHideReadToggle}
              visible={hideReadCheckboxVisible}
            />
            {settingsButton}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UltraFeedHeader;


