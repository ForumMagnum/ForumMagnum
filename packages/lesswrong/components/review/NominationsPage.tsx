import React from 'react';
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
import AllPostsPage from "../posts/AllPostsPage";
import ExternalPostImporter from "../posts/ExternalPostImporter";
import { allPostsParams } from '@/lib/collections/posts/helpers';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles("NominationsPage", (theme: ThemeType) => ({
  headline: {
    color: theme.palette.grey[1000],
    marginBottom: 40,
    ...theme.typography.headerStyle,
    [breakpoints.down('sm')]: {
      marginTop: 20,
      marginBottom: 10,
    }
  },
  root: {
    backgroundColor: theme.palette.background.translucentBackground,
  },
  tabsContainer: {
    paddingTop: 20,
  },
  tab: {
    fontSize: 14,
    //override default tab minWidth
    minWidth: 140,
    [breakpoints.down('xs')]: {
      fontSize: 13,
    }
  },
  title: {
    paddingTop: 16,
    padding: 24,
    width: '100%',
    textAlign: 'center'
  },
  allPosts: {
    // Keeps the list's margins inside the tab's background
    display: 'flow-root',
    '& .SectionTitle-children': {
      position: 'relative',
      left: -36
    },
    '& .SectionTitle-root, .PostsTimeBlock-root > a': {
      position: 'relative',
      left: 12
  }
  },
  externalPostImporter: {
    paddingTop: 24,
  },
  divider: {
    marginRight: 36
  }
}));


const NominationsPage = ({reviewYear}: { reviewYear: ReviewYear }) => {
  const classes = useStyles(styles);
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
    const newQuery = {
      tab: value,
      ...(value === 'all' && allPostsParams(reviewYear)),
      ...(value === 'submitlinkposts' && {tab: 'submitlinkposts'})
    }

    navigate({
      ...location,
      search: `?${qs.stringify(newQuery)}`,
    })
  }

  const activeTab = query.tab || 'votes'

  return <AnalyticsContext pageContext="nominationPage">
    <SingleColumnSection className={classes.root}>
      <div className={classes.tabsContainer}> 
        <Tabs
          value={activeTab}
          onChange={handleChangeTab}
        >
          <Tab
            className={classes.tab}
            value="all"
            label={<LWTooltip title={`All posts from ${reviewYear}`}>All</LWTooltip>}
          />
          <Tab
            className={classes.tab}
            value="submitlinkposts"
            label={<LWTooltip title={`Posts from other sites that are relevant to LessWrong or Alignment Forum`}>Submit LinkPosts</LWTooltip>}
          />
          <div className={classes.divider}/>
          <Tab 
            className={classes.tab} 
            value="votes" 
            label={
            <LWTooltip title={`Posts from ${reviewYear} you've upvoted`}>Voted on</LWTooltip>}
          />
          <Tab
            className={classes.tab}
            value="comments"
            label={<LWTooltip title={`Posts from ${reviewYear} you've commented on`}>Commented on</LWTooltip>}
          />
          <Tab
            className={classes.tab}
            value="read"
            label={<LWTooltip title={`Posts from ${reviewYear} you've read`}>Read</LWTooltip>}
          />
        </Tabs>
      </div>
      {activeTab === 'all' && <div className={classes.allPosts}>
        <AllPostsPage defaultHideSettings postsOnly/>
      </div>}
      {activeTab === 'submitlinkposts' && <div className={classes.externalPostImporter}>
        <ExternalPostImporter />
      </div>}
      {(activeTab === 'votes') && <>
        <SectionTitle title={`Your Strong Upvotes for posts from ${reviewYear}`} titleClassName={classes.title}/>
        <PostsByVoteWrapper voteType="bigUpvote" year={reviewYear}/>
        <SectionTitle title={`Your Upvotes for posts from ${reviewYear}`} titleClassName={classes.title}/>
        <PostsByVoteWrapper voteType="smallUpvote" year={reviewYear}/>
      </>}

      {activeTab === 'comments' && <>
        <SectionTitle title={`Posts from ${reviewYear} you've commented on`} titleClassName={classes.title}/>
        <PostsListUserCommentedOn filter={{startDate, endDate, showEvents: false}} sort={{karma: true}}/>
      </>}

      {activeTab === 'read' && <>
        <SectionTitle title={`Posts from ${reviewYear} you've read`} titleClassName={classes.title}/>
        <ReadHistoryTab groupByDate={false} filter={{startDate, endDate, showEvents: false}} sort={{karma: true}}/>
      </>}
    </SingleColumnSection>
  </AnalyticsContext>
}

export default registerComponent("NominationsPage", NominationsPage, {
  hocs: [withErrorBoundary],
});


