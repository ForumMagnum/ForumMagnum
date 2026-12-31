import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { useCurrentUser } from './withUser';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { ULTRA_FEED_ENABLED_COOKIE, ULTRA_FEED_PAGE_VISITED_COOKIE } from '../../lib/cookies/cookies';
import { ultraFeedEnabledSetting } from '../../lib/instanceSettings';
import SectionFooterCheckbox from "../form-components/SectionFooterCheckbox";

interface FeedSelectorCheckboxProps {
  currentFeedType: 'new' | 'classic';
}

const FeedSelectorCheckbox = ({ currentFeedType }: FeedSelectorCheckboxProps) => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const [cookies, setCookie] = useCookiesWithConsent([ULTRA_FEED_ENABLED_COOKIE, ULTRA_FEED_PAGE_VISITED_COOKIE]);
  
  if (!ultraFeedEnabledSetting.get(forumType) || !currentUser) {
    return null;
  }
  
  const checkboxChecked = currentFeedType === 'new';
  
  const handleToggle = () => {
    const newValue = checkboxChecked ? 'classic' : 'new';
    setCookie(ULTRA_FEED_ENABLED_COOKIE, newValue === 'new' ? 'true' : 'false', { path: "/" });
  };

  return (
    <div className="mr-4 ml-2 flex items-center gap-1">
      <div
        // Override the SectionFooterCheckbox's mobile flex behavior to maintain inline layout
        className="ml-auto flex flex-col items-center [&_.SectionFooterCheckbox-root]:flex-none"
      >
        <SectionFooterCheckbox 
          value={checkboxChecked} 
          onClick={handleToggle} 
          label="Use New Feed"
          labelClassName="whitespace-nowrap"
        />
      </div>
    </div>
  );
};

export default FeedSelectorCheckbox;
