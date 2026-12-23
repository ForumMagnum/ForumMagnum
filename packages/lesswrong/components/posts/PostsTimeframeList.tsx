import React, { useRef, useState } from 'react';
import isEqual from 'lodash/isEqual';
import moment from '../../lib/moment-timezone';
import classNames from 'classnames';
import { getDateRange, loadMoreTimeframeMessages, timeframeToRange, timeframeToTimeBlock, TimeframeType } from './timeframeUtils'
import { useTimezone } from '../common/withTimezone';
import { QueryLink } from '../../lib/reactRouterWrapper';

import PostsTimeBlock, { PostsTimeBlockShortformOption } from './PostsTimeBlock';
import { useOnPropsChanged } from '../hooks/useOnPropsChanged';
import { Typography } from "../common/Typography";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('PostsTimeframeList', (theme: ThemeType) => ({
  loading: {
    opacity: .4,
  },
  loadMore: {
    ...theme.typography.postStyle,
    color: theme.palette.primary.main
  }
}))

// Returns a reference-stable copy of `value` that only changes when `value`
// changes by deep equality, so it can be used as a hook dependency without
// firing on every render when parents pass freshly-built object literals.
function useDeepMemo<T>(value: T): T {
  const ref = useRef(value);
  if (!isEqual(ref.current, value)) {
    ref.current = value;
  }
  return ref.current;
}

// Only a handful of posts are older than this. Without a limit, the links to
// earlier dates would lead crawlers back in time forever.
const EARLIEST_LINKED_DATE = '2006-01-01';

/** The dates that "Load More" adds: earlier ones, or later ones if the list is reversed */
function getLoadMoreRange({after, before, numTimeBlocks, timeBlock, reverse}: {
  after: Date|string,
  before: Date|string,
  numTimeBlocks: number,
  timeBlock: moment.unitOfTime.DurationAs,
  reverse: boolean,
}): {after: string, before: string} {
  const start = moment(reverse ? before : after, 'YYYY-MM-DD');
  const end = start.clone().add(reverse ? numTimeBlocks : -numTimeBlocks, timeBlock);
  const [earlier, later] = reverse ? [start, end] : [end, start];
  return {after: earlier.format('YYYY-MM-DD'), before: later.format('YYYY-MM-DD')};
}

const PostsTimeframeList = ({after, before, timeframe, numTimeBlocks, postListParameters, dimWhenLoading, reverse=false, shortform, includeTags=true, linkLoadMore=false}: {
  after: Date|string,
  before: Date|string,
  timeframe: TimeframeType,
  numTimeBlocks: number,
  postListParameters: PostsViewTerms,
  dimWhenLoading?: boolean,
  reverse?: boolean,
  shortform: PostsTimeBlockShortformOption,
  includeTags: boolean,
  /** Whether the page takes `after` and `before` query parameters, so that "Load More" can be a link */
  linkLoadMore?: boolean,
}) => {
  const classes = useStyles(styles);
  const { timezone } = useTimezone();
  const [dim,setDim] = useState(dimWhenLoading);
  const [displayedNumTimeBlocks,setDisplayedNumTimeBlocks] = useState(numTimeBlocks ?? 10);
  const [beforeState,setBeforeState] = useState(before);
  const [afterState,setAfterState] = useState(after);

  // `postListParameters` is re-created as a fresh object on every parent
  // render (e.g. opening the settings panel), so depending on it directly
  // with reference equality would make the effect below fire spuriously,
  // re-dimming the list with no actual reload in progress. Stabilize the
  // reference via deep equality so we only react to real changes.
  const stablePostListParameters = useDeepMemo(postListParameters);

  useOnPropsChanged(() => {
    setBeforeState(before);
    setAfterState(after);
    setDim(!!dimWhenLoading);
    setDisplayedNumTimeBlocks(numTimeBlocks);
  }, [before, after, timeframe, stablePostListParameters]);
  
  const timeBlock = timeframeToTimeBlock[timeframe]
  const loadMoreRange = getLoadMoreRange({after: afterState, before: beforeState, numTimeBlocks, timeBlock, reverse});

  const loadMoreTimeBlocks = (e: React.MouseEvent) => {
    e.preventDefault();
    if (reverse) {
      setBeforeState(loadMoreRange.before);
    } else {
      setAfterState(loadMoreRange.after);
    }
    setDisplayedNumTimeBlocks(displayedNumTimeBlocks + (numTimeBlocks ?? 10));
  }

  // Calculating when all the components have loaded looks like a mess of
  // brittleness, we'll just cease to be dim as soon as a single timeBlock has
  // loaded
  const timeBlockLoadComplete = () => {
    if (dim) {
      setDim(false);
    }
  }
  const dates = getDateRange(afterState, beforeState, timeBlock)
  const orderedDates = reverse ? [...dates].reverse() : dates

  const renderLoadMoreTimeBlocks = dates.length && dates.length > 1
  
  return (
    <div className={classNames({[classes.loading]: dim})}>
      {orderedDates.slice(0, displayedNumTimeBlocks).map((date, index) => {
        const startDate = moment.tz(date, timezone);
        const { before, after } = timeframeToRange({startDate, timeBlock, timezone});
        return <PostsTimeBlock
          key={date.toString()+postListParameters?.limit}
          dateForTitle={startDate}
          getTitle={(size) => getTimeBlockTitle(startDate, timeframe, size)}
          before={before} after={after}
          timeframe={timeframe}
          terms={{
            limit: 16,
            ...postListParameters,
          }}
          timeBlockLoadComplete={timeBlockLoadComplete}
          hideIfEmpty={index===0}
          isMostRecent={date === dates[0]}
          shortform={shortform}
          includeTags={includeTags}
        />
      })}
      {renderLoadMoreTimeBlocks &&
        <Typography
          variant="body1"
          className={classes.loadMore}
        >
          {linkLoadMore && loadMoreRange.before > EARLIEST_LINKED_DATE
            ? <QueryLink merge rel="nofollow" query={loadMoreRange} onClick={loadMoreTimeBlocks}>
                {loadMoreTimeframeMessages[timeframe]}
              </QueryLink>
            : <a onClick={loadMoreTimeBlocks}>{loadMoreTimeframeMessages[timeframe]}</a>}
        </Typography>
      }
    </div>
  )
};

const isToday = (date: moment.Moment) => date.isSameOrAfter(moment(0, "HH"));

export const getTimeBlockTitle = (
  startDate: moment.Moment,
  timeframe: TimeframeType,
  size: 'xsDown' | 'smUp' | null,
) => {
  if (timeframe === 'yearly') {
    return startDate.format('YYYY');
  }
  if (timeframe === 'monthly') {
    return startDate.format('MMMM YYYY');
  }

  const result = size === 'smUp'
    ? startDate.format('ddd, MMM Do YYYY')
    : startDate.format('dddd, MMMM Do YYYY');
  if (timeframe === 'weekly') {
    return `Week Of ${result}`;
  }
  return result;
}

export default PostsTimeframeList;


