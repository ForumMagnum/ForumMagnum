import React from 'react';
import classNames from 'classnames';
import { useLocation, useNavigate } from '../../lib/routeUtil';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { useCurrentUser } from '../common/withUser';
import Tabs from '@/lib/vendor/@material-ui/core/src/Tabs';
import Tab from '@/lib/vendor/@material-ui/core/src/Tab';
import {AnalyticsContext} from '@/lib/analyticsEvents'
import withErrorBoundary from '@/components/common/withErrorBoundary'
import qs from 'qs'
import { eligibleToNominate, ReviewYear } from '@/lib/reviewUtils';
import SectionTitle from "../common/SectionTitle";
import SingleColumnSection from "../common/SingleColumnSection";
import PostsByVoteWrapper from "../posts/PostsByVoteWrapper";
import ReadHistoryTab from "../bookmarks/ReadHistoryTab";
import PostsListUserCommentedOn from "./PostsListUserCommentedOn";
import { Typography } from "../common/Typography";
import LWTooltip from "../common/LWTooltip";
import NominationsAllPosts from "./NominationsAllPosts";
import ExternalPostImporter from "../posts/ExternalPostImporter";

const TAB_CLASSES = classNames(
  "text-[14px] max-sm:text-[13px]",
  //override default tab minWidth
  "min-w-[140px]",
);

const NominationsPage = ({reviewYear}: { reviewYear: ReviewYear }) => {
  const currentUser = useCurrentUser()
  const navigate = useNavigate()
  const {location, query} = useLocation()
  if (!eligibleToNominate(currentUser)) {
    return <SingleColumnSection>
      <Typography variant="body2">
        You are not eligible to nominate posts for this year.
      </Typography>
    </SingleColumnSection>
  }

  const startDate = new Date(reviewYear, 0, 1)
  const endDate = new Date(reviewYear + 1, 0, 1)

  const handleChangeTab = (e: React.ChangeEvent, value: string) => {
    navigate({
      ...location,
      search: `?${qs.stringify({tab: value})}`,
    })
  }

  const activeTab = query.tab || 'votes'

  return <AnalyticsContext pageContext="nominationPage">
    <SingleColumnSection className="bg-translucent-background">
      <div className="pt-5">
        <Tabs
          value={activeTab}
          onChange={handleChangeTab}
        >
          <Tab
            className={TAB_CLASSES}
            value="all"
            label={<LWTooltip title={`All posts from ${reviewYear}`}>All</LWTooltip>}
          />
          <Tab
            className={TAB_CLASSES}
            value="submitlinkposts"
            label={<LWTooltip title={`Posts from other sites that are relevant to LessWrong or Alignment Forum`}>Submit LinkPosts</LWTooltip>}
          />
          <div className="mr-9"/>
          <Tab 
            className={TAB_CLASSES}
            value="votes" 
            label={
            <LWTooltip title={`Posts from ${reviewYear} you've upvoted`}>Voted on</LWTooltip>}
          />
          <Tab
            className={TAB_CLASSES}
            value="comments"
            label={<LWTooltip title={`Posts from ${reviewYear} you've commented on`}>Commented on</LWTooltip>}
          />
          <Tab
            className={TAB_CLASSES}
            value="read"
            label={<LWTooltip title={`Posts from ${reviewYear} you've read`}>Read</LWTooltip>}
          />
        </Tabs>
      </div>
      {activeTab === 'all' && <NominationsAllPosts reviewYear={reviewYear}/>}
      {activeTab === 'submitlinkposts' && <div className="pt-6">
        <ExternalPostImporter />
      </div>}
      {(activeTab === 'votes') && <>
        <SectionTitle title={`Your Strong Upvotes for posts from ${reviewYear}`} titleClassName="w-full px-6 pt-4 pb-6 text-center"/>
        <PostsByVoteWrapper voteType="bigUpvote" year={reviewYear}/>
        <SectionTitle title={`Your Upvotes for posts from ${reviewYear}`} titleClassName="w-full px-6 pt-4 pb-6 text-center"/>
        <PostsByVoteWrapper voteType="smallUpvote" year={reviewYear}/>
      </>}

      {activeTab === 'comments' && <>
        <SectionTitle title={`Posts from ${reviewYear} you've commented on`} titleClassName="w-full px-6 pt-4 pb-6 text-center"/>
        <PostsListUserCommentedOn filter={{startDate, endDate, showEvents: false}} sort={{karma: true}}/>
      </>}

      {activeTab === 'read' && <>
        <SectionTitle title={`Posts from ${reviewYear} you've read`} titleClassName="w-full px-6 pt-4 pb-6 text-center"/>
        <ReadHistoryTab groupByDate={false} filter={{startDate, endDate, showEvents: false}} sort={{karma: true}}/>
      </>}
    </SingleColumnSection>
  </AnalyticsContext>
}

export default registerComponent("NominationsPage", NominationsPage, {
  hocs: [withErrorBoundary],
});


