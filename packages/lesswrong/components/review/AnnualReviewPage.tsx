"use client";

import React, { useState } from 'react';
import { useLocation, useNavigate } from '../../lib/routeUtil';
import { getReviewPhase, getReviewYearFromString } from '@/lib/reviewUtils';
import { useCurrentUser } from '../common/withUser';
import Tabs from '@/lib/vendor/@material-ui/core/src/Tabs';
import Tab from '@/lib/vendor/@material-ui/core/src/Tab';
import qs from 'qs'
import classNames from 'classnames';
import SingleColumnSection from '../common/SingleColumnSection';
import NominationsPage from './NominationsPage';
import FrontpageReviewWidget from "./FrontpageReviewWidget";
import ReviewVotingPage from "./ReviewVotingPage";
import ReviewVotingExpandedPost from "./ReviewVotingExpandedPost";
import ReviewsPage from "./ReviewsPage";
import ReviewPhaseInformation from "./ReviewPhaseInformation";
import QuickReviewPage from "./QuickReviewPage";
import { useStyles } from '@/components/hooks/useStyles';
import { defineStyles } from '@/components/hooks/defineStyles';
import { getClassName } from '@/lib/jssStyles';
import type { MuiTabStyles } from '@/lib/vendor/@material-ui/core/src/Tab/Tab';

const styles = defineStyles("AnnualReviewPage", (theme: ThemeType) => ({
  tab: {
    fontSize: '1rem',
    minWidth: 120,
    padding: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    marginRight: 8,
    marginLeft: 8,
    '&:first-child': {
      marginLeft: 0,
    },
    '&:last-child': {
      marginRight: 0,
    },
    [`& .${getClassName<MuiTabStyles>("MuiTab", "wrapper")}`]: {
    },
    color: theme.palette.grey[900],
    backgroundColor: theme.palette.grey[300],
    [`&.${getClassName<MuiTabStyles>("MuiTab", "selected")}`]: {
      backgroundColor: theme.palette.background.translucentBackground,
      margin: 0,
      borderRight: `1px solid ${theme.palette.greyAlpha(0.08)}`,
      borderLeft: `1px solid ${theme.palette.greyAlpha(0.08)}`,
      borderTop: `1px solid ${theme.palette.greyAlpha(0.08)}`,
      borderBottom: 'none',
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    }
  },
}));

export const AnnualReviewPage = ({year}: {year: string}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser()
  const navigate = useNavigate()
  const { query, location } = useLocation()
  const reviewYear = getReviewYearFromString(year)

  // Derive activeTab from the current pathname
  let activeTab: 'reviewVoting' | 'nominatePosts' | 'reviews' | 'quickReview' | null = null;
  if (location.pathname.includes('reviewVoting')) {
    activeTab = 'reviewVoting';
  } else if (location.pathname.includes('nominatePosts')) {
    activeTab = 'nominatePosts';
  } else if (location.pathname.includes('reviews')) {
    activeTab = 'reviews';
  } else if (location.pathname.includes('quickReview')) {
    activeTab = 'quickReview';
  }

  const handleChangeTab = (e: React.ChangeEvent<{}>, value: string) => {
    let newPathname = '';
    let newQuery = query;

    if (value === 'reviewVoting') {
      newPathname = `/reviewVoting/${reviewYear}`;
      newQuery = { }
    } else if (value === 'nominatePosts') {
      newPathname = `/nominatePosts/${reviewYear}`;
      newQuery = { ...newQuery, tab: 'all' };
    } else if (value === 'reviews') {
      newPathname = `/reviews/${reviewYear}`;
    } else if (value === 'quickReview') {
      newPathname = `/quickReview/${reviewYear}`;
    }

    navigate({
      pathname: newPathname,
      search: `?${qs.stringify(newQuery)}`,
    });
  }

  const reviewPhase = getReviewPhase(reviewYear)

  const [expandedPost, setExpandedPost] = useState<PostsReviewVotingList|null>(null)
  
  if (!reviewYear) {
    return <SingleColumnSection>
      {year} is not a valid review year.
    </SingleColumnSection>
  }

  if (!currentUser && activeTab !== 'reviews') {
    return <SingleColumnSection>
      You must be logged in to view the annual review.
    </SingleColumnSection>
  }

  return <div className={classNames(
    "flex transition-[justify-content] duration-200 ease-in-out",
    expandedPost ? "items-start justify-around pb-[175px] max-md:block" : "justify-center",
  )}>
      <div className={classNames(
        "sticky top-[72px] h-[90vh] scrollbar-none overflow-scroll pr-9 pl-6 max-md:tw-static max-md:h-auto max-md:overflow-visible max-md:px-0 [&::-webkit-scrollbar]:hidden",
        expandedPost ? "w-full max-w-section" : "w-[0%]",
      )}>
        {expandedPost && <ReviewVotingExpandedPost key={expandedPost?._id} post={expandedPost} setExpandedPost={setExpandedPost}/>}
      </div>
      <div className={classNames("w-full max-w-section max-md:[grid-area:unset]", expandedPost && "opacity-25")}>
        <FrontpageReviewWidget showFrontpageItems={false} reviewYear={reviewYear}/>
        <ReviewPhaseInformation reviewYear={reviewYear} reviewPhase={reviewPhase}/>
        <Tabs
            value={activeTab}
            onChange={handleChangeTab}
            fullWidth
            className="mt-3 w-full [&_.MuiTabs-indicator]:h-full [&_.MuiTabs-indicator]:bg-transparent"
          >
            {reviewPhase === 'REVIEWS' && <Tab
              label="Quick Review"
              value="quickReview"
              className={classes.tab}
            />}
            {reviewPhase === 'NOMINATIONS' && <Tab
              label="Find Posts to Nominate"
              value="nominatePosts"
              className={classes.tab}
            />}
            <Tab
              label={reviewPhase === 'NOMINATIONS' ? "Vote on Nominated Posts" : "Advanced Review"}
              value="reviewVoting"
              className={classes.tab}
            />
            {reviewPhase !== 'NOMINATIONS' && <Tab
              label="Review Leaderboard"
              value="reviews"
              className={classes.tab}
            />}
        </Tabs>
        <div className="shadow-[0_4px_4px_--alpha(var(--lw-color-grey-alpha)/10%)]">
          {activeTab === 'nominatePosts' && <NominationsPage reviewYear={reviewYear}/>}
          {activeTab === 'reviewVoting' && <ReviewVotingPage reviewYear={reviewYear} expandedPost={expandedPost} setExpandedPost={setExpandedPost}/>}
          {activeTab === 'reviews' && <ReviewsPage reviewYear={reviewYear} />}
          {activeTab === 'quickReview' && <QuickReviewPage reviewYear={reviewYear} />}
        </div>
    </div>
  </div>
}

export default AnnualReviewPage;


