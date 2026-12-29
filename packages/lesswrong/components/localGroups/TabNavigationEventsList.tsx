import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import moment from '../../lib/moment-timezone';
import { useTimezone } from '../common/withTimezone';
import { twoLineEventsSidebarABTest } from '../../lib/abTests';
import { useABTest } from '../hooks/useAbTests';
import classNames from 'classnames';
import LWTooltip from "../common/LWTooltip";
import TabNavigationSubItem from "../common/TabNavigationMenu/TabNavigationSubItem";
import { MenuItemLink } from "../common/Menus";
import TimeTag from "../common/TimeTag";
import FormatDate from "../common/FormatDate";
import EventTime from "./EventTime";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import withErrorBoundary from '../common/withErrorBoundary';
import { defineStyles, safeForDarkMode } from '../hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const PostsListMultiQuery = gql(`
  query multiPostTabNavigationEventsListQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SidebarEvent
      }
      totalCount
    }
  }
`);

const YESTERDAY_STRING = "[Yesterday]"
const TODAY_STRING = "[Today]"
const TOMORROW_STRING = "[Tomorrow]"

const styles = defineStyles("TabNavigationEventsList", (theme: ThemeType) => ({
  eventWrapper: {
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    paddingRight: 0,
    '&:hover': {
      opacity: 1,
      backgroundColor: 'transparent' // Prevent MUI default behavior of rendering solid background on hover
    }
  },
  twoLine: {
    height: "auto",
  },
  city: {
    marginLeft: 6,
  },
  date: {
    marginRight: 6,
  },
  displayTime: {
    fontSize: ".85rem",
    position: "relative",
    top: -1,
    color: theme.palette.text.slightlyIntense,
    marginRight: 8,
  },
  yesterday: {
    color: "unset"
  },
  tooltipTitle: {
    fontWeight: 600,
  },
  tooltipLogisticsTitle: {
    marginTop: 8
  },
  highlight: {
    marginTop: 8,
    marginBottom: 16,
    fontSize: "1.1rem",
    [breakpoints.down('sm')]: {
      display: "none"
    },
    '& img': {
      display:"none"
    },
    '& h1': {
      fontSize: "1.2rem"
    },
    '& h2': {
      fontSize: "1.2rem"
    },
    '& h3': {
      fontSize: "1.1rem"
    },
    '& hr': {
      display: "none"
    },
  },
  tooltipDivider: {
    borderTop: safeForDarkMode("solid 1px rgba(255,255,255,.2)"),
    width: 25,
    marginTop: 16,
    marginBottom: 16
  },
  event: {
    textOverflow: "ellipsis",
  },
  twoLineEvent: {
    lineHeight: "1.3rem !important",
  },
  dot: {
    color: theme.palette.grey[500]
  }
}));

const TabNavigationEventsList = ({ terms, onClick }: {
  terms: PostsViewTerms,
  onClick: () => void,
}) => {
  const classes = useStyles(styles);
  const { view, limit, ...selectorTerms } = terms;
  const { data } = useQuery(PostsListMultiQuery, {
    variables: {
      selector: { [view]: selectorTerms },
      limit: limit ?? 10,
      enableTotal: false,
    },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.posts?.results;

  const abTestGroup = useABTest(twoLineEventsSidebarABTest);
  const EventComponent = (abTestGroup === "expanded") ? TabNavigationEventTwoLines : TabNavigationEventSingleLine;
  if (!results) return null
  
  return <div>
    {results.map((event) =>
      <LWTooltip
        key={event._id}
        placement="right-start"
        title={<EventSidebarTooltip event={event}/>}
      >
        <EventComponent
          event={event}
          onClick={onClick}
        />
      </LWTooltip>)}
  </div>
}

const TabNavigationEventSingleLineInner = ({event, onClick}: {
  event: SidebarEvent,
  onClick: () => void,
}) => {
  const classes = useStyles(styles);
  const { timezone } = useTimezone();
  const startTime = event.startTime && moment(event.startTime).tz(timezone)

  const displayTime = startTime ? startTime.calendar(undefined, {
    sameDay: `[${TODAY_STRING}]`,
    nextDay: `[${TOMORROW_STRING}]`,
    nextWeek: ' ',
    lastDay: `[${YESTERDAY_STRING}]`,
    lastWeek: ' ',
    sameElse: ' ',
  }) : ' '

  return <MenuItemLink
    onClick={onClick}
    to={postGetPageUrl(event)}
    className={classes.eventWrapper}
  >
    <TabNavigationSubItem className={classes.event}>
      {(event.startTime && displayTime && displayTime !== " ") && <TimeTag className={classNames(
        classes.displayTime, {[classes.yesterday]: displayTime === YESTERDAY_STRING})
      } dateTime={event.startTime}>
        {displayTime}
      </TimeTag>}
      <span>{event.title}</span>
    </TabNavigationSubItem>
  </MenuItemLink>
};
const TabNavigationEventSingleLine = registerComponent("TabNavigationEventSingleLine", TabNavigationEventSingleLineInner, {
  hocs: [withErrorBoundary]
});

const TabNavigationEventTwoLinesInner = ({event, onClick}: {
  event: SidebarEvent,
  onClick: () => void,
}) => {
  const classes = useStyles(styles);
  const isOnline = event.onlineEvent || !event.location;
  const cityName = isOnline ? "Online" : event.cityName;
  
  return <MenuItemLink
    onClick={onClick}
    to={postGetPageUrl(event)}
    className={classNames(classes.eventWrapper, classes.twoLine)}
  >
    <TabNavigationSubItem className={classNames(classes.event, classes.twoLineEvent)}>
      <span>{event.title}</span>
      <div/>
      <span>
        {event.startTime && <FormatDate className={classes.date} date={event.startTime} format={"ddd MMM D"} tooltip={false} />}
        {cityName && <>
          <span className={classes.dot}>{"•"}</span>
          <span className={classes.city}>{cityName}</span>
        </>}
      </span>
    </TabNavigationSubItem>
  </MenuItemLink>
};
const TabNavigationEventTwoLines = registerComponent("TabNavigationEventTwoLines", TabNavigationEventTwoLinesInner, {
  hocs: [withErrorBoundary]
});

const EventSidebarTooltip = ({event}: {
  event: SidebarEvent,
}) => {
  const classes = useStyles(styles);
  const highlight = event.contentsExcerpt?.htmlExcerpt;
  return <div>
    {event.group && <div className="type-tiny-text">{event.group.name}</div>}
    <div className={classes.tooltipTitle}>{event.title}</div>
    <div className={classNames("type-tiny-text italic", classes.tooltipLogisticsTitle)}>
      {event.onlineEvent ? "Online Event" : "Location"}
    </div>
    {!event.onlineEvent && <div>{event.location}</div>}
    <div className={classNames("type-tiny-text italic", classes.tooltipLogisticsTitle)}>Time</div>
    <div>
      {event.startTime
        ? <EventTime post={event} />
        : <span>Start time TBD</span>}
    </div>
    {highlight && <React.Fragment>
        <div className={classes.tooltipDivider} />
        <div className={classNames("type-tiny-text italic", classes.tooltipLogisticsTitle)}>Description</div>
        <div dangerouslySetInnerHTML={{__html: highlight}} className={classes.highlight} />
      </React.Fragment>}
  </div>
}

export default TabNavigationEventsList;


