import React from 'react';
import FormatDate, { ExpandedDate } from '../common/FormatDate';
import moment from '../../lib/moment-timezone';
import classNames from 'classnames';
import { useCurrentTime } from '../../lib/utils/timeUtil';
import { formatRelative } from '@/lib/utils/timeFormat';
import EventTime from "../localGroups/EventTime";
import PostsItem2MetaInfo from "./PostsItem2MetaInfo";
import LWTooltip from "../common/LWTooltip";
import TimeTag from "../common/TimeTag";
import type { TooltipPlacement } from "../common/TooltipGroup";

const HOUR_IN_MS = 60*60*1000;

const DATE_CLASSES = "cursor-pointer text-[1rem]! text-slightly-intense2! max-sm:w-auto";
const START_TIME_CLASSES = classNames(DATE_CLASSES, "w-[72px] font-[300]");

const PostsItemDate = ({post, includeAgo, useCuratedDate, emphasizeIfNew, tooltipPlacement="right"}: {
  post: PostsBase,
  includeAgo?: boolean,
  useCuratedDate?: boolean,
  emphasizeIfNew?: boolean,
  tooltipPlacement?: TooltipPlacement,
}) => {
  const now = useCurrentTime();
  if (post.isEvent && post.startTime) {
    return <LWTooltip
      placement={tooltipPlacement}
      title={<span>
        <div className="type-tiny-text italic">Event starts at</div>
        <EventTime post={post} />
      </span>}
    >
      <PostsItem2MetaInfo className={START_TIME_CLASSES}>
        {moment(post.startTime).format("YYYY")===moment(now).format("YYYY")
          ? <FormatDate date={post.startTime} format={"MMM Do"} tooltip={false}/>
          : <FormatDate date={post.startTime} format={"YYYY MMM Do"} tooltip={false}/>
        }
      </PostsItem2MetaInfo>
    </LWTooltip>
  }

  if (post.isEvent && !post.startTime) {
    return <LWTooltip
      placement={tooltipPlacement}
      title={<span>To Be Determined</span>}
    >
      <PostsItem2MetaInfo className={START_TIME_CLASSES}>
        TBD
      </PostsItem2MetaInfo>
    </LWTooltip>
  }

  const dateToDisplay = useCuratedDate
    ? post.curatedDate || post.postedAt
    : post.postedAt;
  const timeFromNow = formatRelative(new Date(dateToDisplay), now);
  const ago = includeAgo && timeFromNow !== "now"
    ? <span className="max-sm:hidden">&nbsp;ago</span>
    : null;

  const isEmphasized = emphasizeIfNew && Math.abs(new Date(post.postedAt).getTime() - now.getTime()) < 48*HOUR_IN_MS

  const dateElement = (
    <PostsItem2MetaInfo className={classNames(
      DATE_CLASSES,
      "w-[38px]",
      isEmphasized ? "font-normal" : "font-[300]",
    )}>
      <TimeTag dateTime={dateToDisplay}>
        {timeFromNow}
        {ago}
      </TimeTag>
    </PostsItem2MetaInfo>
  );

  if (post.curatedDate) {
    return <LWTooltip
      placement={tooltipPlacement}
      title={<div>
        <div>Curated on <ExpandedDate date={post.curatedDate}/></div>
        <div>Posted on <ExpandedDate date={post.postedAt}/></div>
      </div>}
    >
      {dateElement}
    </LWTooltip>
  }

  return <LWTooltip
    placement={tooltipPlacement}
    title={<ExpandedDate date={post.postedAt}/>}
  >
    {dateElement}
  </LWTooltip>
}

export default PostsItemDate



