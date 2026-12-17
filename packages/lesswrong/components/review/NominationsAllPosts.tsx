import React, { Ref, useState } from 'react';
import { useLocation } from '@/lib/routeUtil';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import moment from '@/lib/moment-timezone';
import type { ReviewYear } from '@/lib/reviewUtils';
import { DEFAULT_LOW_KARMA_THRESHOLD, MAX_LOW_KARMA_THRESHOLD, POST_SORTING_MODES } from '@/lib/collections/posts/views';
import { getSortOrderOptions } from '@/lib/collections/posts/dropdownOptions';
import { useTimezone } from '../common/withTimezone';
import { TooltipRef } from '../common/FMTooltip';
import DeferRender from '../common/DeferRender';
import AnimatedCollapse from '../common/AnimatedCollapse';
import SectionTitle from '../common/SectionTitle';
import SettingsButton from '../icons/SettingsButton';
import PostsListSettings from '../posts/PostsListSettings';
import PostsTimeBlock, { type PostsTimeBlockStyles } from '../posts/PostsTimeBlock';
import { getTimeBlockTitle } from '../posts/PostsTimeframeList';
import { getDateRange, timeframeToRange, timeframeToTimeBlock } from '../posts/timeframeUtils';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { getClassName } from '@/lib/jssStyles';

const styles = defineStyles("NominationsAllPosts", () => ({
  root: {
    // Keeps the lists' margins inside the background that the tab is shown on
    display: 'flow-root',
    [`& .${getClassName<PostsTimeBlockStyles>("PostsTimeBlock", "timeBlockTitle")}`]: {
      paddingLeft: 12,
    },
  },
  title: {
    cursor: "pointer",
  },
  sectionTitle: {
    paddingLeft: 12,
    paddingRight: 24,
  },
}));

const TIMEFRAMES = ['yearly', 'monthly'] as const;

const POSTS_PER_TIME_BLOCK = {
  yearly: 100,
  monthly: 20,
};

const NominationsAllPosts = ({reviewYear}: {reviewYear: ReviewYear}) => {
  const classes = useStyles(styles);
  const { query } = useLocation();
  const { timezone } = useTimezone();
  const [showSettings, setShowSettings] = useState(false);

  const currentTimeframe = query.timeframe === 'monthly' ? 'monthly' : 'yearly';
  const sortingParam = query.sortedBy || 'top';
  const currentSorting = POST_SORTING_MODES.has(sortingParam) ? sortingParam : 'top';
  const currentFilter = query.filter || 'all';
  const currentShowLowKarma = parseInt(query.karmaThreshold) === MAX_LOW_KARMA_THRESHOLD;
  const currentIncludeEvents = query.includeEvents === 'true';

  const terms: PostsViewTerms = {
    view: 'timeframe',
    karmaThreshold: currentShowLowKarma ? MAX_LOW_KARMA_THRESHOLD : DEFAULT_LOW_KARMA_THRESHOLD,
    excludeEvents: !currentIncludeEvents && currentFilter !== 'events',
    filter: currentFilter,
    sortedBy: currentSorting,
    requiredUnnominated: true,
    limit: POSTS_PER_TIME_BLOCK[currentTimeframe],
  };

  const timeBlock = timeframeToTimeBlock[currentTimeframe];
  const timeBlockStartDates = getDateRange(`${reviewYear}-01-01`, `${reviewYear + 1}-01-01`, timeBlock);

  return <AnalyticsContext pageSectionContext="nominationsAllPosts">
    <div className={classes.root}>
      <DeferRender ssr={false}>
        <TooltipRef
          title={`${showSettings ? "Hide" : "Show"} options for sorting and filtering`}
          placement="top-end"
        >
          {(ref: Ref<HTMLDivElement>) => <div ref={ref} className={classes.title} onClick={() => setShowSettings(!showSettings)}>
            <SectionTitle title="All Posts" rootClassName={classes.sectionTitle}>
              <SettingsButton label={`Sorted by ${getSortOrderOptions()[currentSorting].label}`}/>
            </SectionTitle>
          </div>}
        </TooltipRef>
        <AnimatedCollapse expanded={showSettings}>
          <PostsListSettings
            hidden={false}
            currentTimeframe={currentTimeframe}
            currentSorting={currentSorting}
            currentFilter={currentFilter}
            currentShowLowKarma={currentShowLowKarma}
            currentIncludeEvents={currentIncludeEvents}
            timeframes={TIMEFRAMES}
            showTimeframe
          />
        </AnimatedCollapse>
        {timeBlockStartDates.map((date, index) => {
          const startDate = moment.tz(date, timezone);
          const { before, after } = timeframeToRange({startDate, timeBlock, timezone});
          return <PostsTimeBlock
            key={`${currentTimeframe}-${date}`}
            dateForTitle={startDate}
            getTitle={(size) => getTimeBlockTitle(startDate, currentTimeframe, size)}
            before={before}
            after={after}
            timeframe={currentTimeframe}
            terms={terms}
            timeBlockLoadComplete={() => {}}
            hideIfEmpty={false}
            isMostRecent={index === 0}
            shortform="none"
            includeTags={false}
            groupByPostType={false}
            showDivider={false}
            showTagFilter
            linkTitle={false}
          />
        })}
      </DeferRender>
    </div>
  </AnalyticsContext>
}

export default NominationsAllPosts;
