"use client";

import { registerComponent } from '../../lib/vulcan-lib/components';
import React, { useEffect, useState } from 'react';
import withErrorBoundary from '../common/withErrorBoundary';
import {AnalyticsContext} from "../../lib/analyticsEvents";
import {useCurrentUser} from "../common/withUser"
import Tabs from '@/lib/vendor/@material-ui/core/src/Tabs';
import Tab from '@/lib/vendor/@material-ui/core/src/Tab';
import { useNavigate, useSubscribedLocation } from "../../lib/routeUtil";
import ErrorAccessDenied from "../common/ErrorAccessDenied";
import SingleColumnSection from "../common/SingleColumnSection";
import { Typography } from "../common/Typography";
import BookmarksTab from "./BookmarksTab";
import ReadHistoryTab from "./ReadHistoryTab";
import VoteHistoryTab from "./VoteHistoryTab";

type TabType = 'bookmarks' | 'readhistory' | 'votehistory';

const BookmarksPage = () => {
  const navigate = useNavigate();
  const hash = useSubscribedLocation(({ location }) => location.hash);
  const [activeTab, setActiveTab] = useState<TabType>('bookmarks')
  
  useEffect(() => {
    // unfortunately the hash is unavailable on the server, so we check it here instead
    if (hash === '#readhistory') {
      setActiveTab('readhistory')
    } else if (hash === '#votehistory') {
      setActiveTab('votehistory')
    }
  }, [hash])
  
  const handleChangeTab = (e: React.ChangeEvent, value: TabType) => {
    setActiveTab(value)
    navigate({hash: `#${value}`}, {replace: true, scroll: false})
  }

  const currentUser = useCurrentUser()
  if (!currentUser) {
    return <ErrorAccessDenied />
  }
  return <AnalyticsContext pageContext="bookmarksPage" capturePostItemOnMount>
    <SingleColumnSection>
      <Typography variant="display2" className="mt-0 mb-5 font-serif text-grey-1000 max-md:mt-5 max-md:mb-2.5">
        Saved & Read
      </Typography>
      <Tabs
        value={activeTab}
        onChange={handleChangeTab}
        className="mb-5"
      >
        <Tab className="text-[14px] max-sm:text-[13px]" value='bookmarks' label={'Bookmarks'} />
        <Tab className="text-[14px] max-sm:text-[13px]" value='readhistory' label='Read History' />
        <Tab className="text-[14px] max-sm:text-[13px]" value='votehistory' label='Vote History' />
      </Tabs>
      {activeTab === 'bookmarks' && <BookmarksTab />}
      {activeTab === 'readhistory' && <ReadHistoryTab />}
      {activeTab === 'votehistory' && <VoteHistoryTab />}
    </SingleColumnSection>
  </AnalyticsContext>
}

export default registerComponent('BookmarksPage', BookmarksPage, {
  hocs: [withErrorBoundary],
});
