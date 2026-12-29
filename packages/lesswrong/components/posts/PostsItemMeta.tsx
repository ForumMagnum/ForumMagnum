import { useForumType } from '@/components/hooks/useForumType';
import React, { FC } from 'react';
import classNames from 'classnames';
import { AnalyticsContext } from '../../lib/analyticsEvents'
import EventTime from "../localGroups/EventTime";
import EventVicinity from "../localGroups/EventVicinity";
import FormatDate from "../common/FormatDate";
import FooterTagList from "../tagging/FooterTagList";
import PostsUserAndCoauthors from "./PostsUserAndCoauthors";
import LWTooltip from "../common/LWTooltip";
import AddToCalendarButton from "./AddToCalendar/AddToCalendarButton";
import { maybeDate } from '@/lib/utils/dateUtils';
import { useIsOnGrayBackground } from '../hooks/useIsOnGrayBackground';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('PostsItemMeta', (theme: ThemeType) => ({
  onGrayBackground: {
    ...(theme.dark && {
      color: theme.palette.greyAlpha(1),
    }),
  },
  read: {
    opacity: ".8"
  },
  karma: {
    minWidth:20,
    textAlign: "center",
    display: "inline-block",
  },
  info: {
    display: "inline",
    color: theme.palette.text.dim3,
    marginRight: 8,
    fontSize: "1.1rem",
  },
  calendarIcon: {
    marginRight: 8
  }
}))

export type PostsItemMetaStyles = typeof styles;

export const DateWithoutTime: FC<{date: Date}> = ({date}) => {
  return <FormatDate date={date} granularity='date' format={"MMM Do"} />
}

const PostsItemMeta = ({post, read, hideTags}: {
  post: PostsList,
  read?: boolean,
  hideTags?: boolean,
}) => {
  const { isAF } = useForumType();
  const classes = useStyles(styles);
  const baseScore = isAF ? post.afBaseScore : post.baseScore
  const showAfScore = (!isAF && post.af);
  const afBaseScore = showAfScore ? post.afBaseScore : null
  const isOnGrayBackground = useIsOnGrayBackground();

  return <span className={classNames(read && classes.read, isOnGrayBackground && classes.onGrayBackground)}>
      {!post.shortform && !post.isEvent && <span className={classNames("type-comment", classes.info)}>
        <LWTooltip title={<div>
          This post has { baseScore || 0 } karma<br/>
          ({ post.voteCount} votes)
        </div>}>
          <span className={classes.karma}>
            { baseScore || 0 }
          </span>
        </LWTooltip>
      </span>}

      { post.isEvent && <span className={classNames("type-comment", classes.info)}>
        {post.startTime && (
          <span className={classes.calendarIcon}>
            <AddToCalendarButton post={post} />
          </span>
        )}
        {post.startTime
          ? <LWTooltip title={<EventTime post={post} />}>
              <DateWithoutTime date={maybeDate(post.startTime)} />
            </LWTooltip>
          : <LWTooltip title={<span>To Be Determined</span>}>
              <span>TBD</span>
            </LWTooltip>}
      </span>}

      { post.isEvent && !post.onlineEvent && <span className={classNames("type-comment", classes.info)}>
        <EventVicinity post={post} />
      </span>}

      <span className={classNames("type-comment", classes.info)}>
        <PostsUserAndCoauthors post={post} showMarkers />
      </span>

      { showAfScore && <span className={classNames("type-comment", classes.info)}>
        <LWTooltip title={<div>
          { afBaseScore } karma on alignmentforum.org
        </div>}>
          <span>Ω { afBaseScore }</span>
        </LWTooltip>
      </span>}

      {!post.isEvent && !hideTags && <span className={classNames("type-comment", classes.info)}>
        <AnalyticsContext pageElementContext="tagsList">
          <FooterTagList post={post} hideScore hideAddTag smallText/>
        </AnalyticsContext>
      </span>}

      {post.postedAt && !post.isEvent && <span className={classNames("type-comment", classes.info)}>
        <FormatDate date={post.postedAt}/>
      </span>}
    </span>
};

export default PostsItemMeta;


