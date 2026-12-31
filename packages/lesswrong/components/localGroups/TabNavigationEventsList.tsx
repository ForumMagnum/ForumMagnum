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
import { safeForDarkMode } from '../hooks/defineStyles';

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

const EVENT_WRAPPER_CLASSES = classNames(
  "p-0! hover:opacity-100",
  // Prevent MUI default behavior of rendering solid background on hover
  "hover:bg-transparent",
);

const TabNavigationEventsList = ({ terms, onClick }: {
  terms: PostsViewTerms,
  onClick: () => void,
}) => {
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
    className={EVENT_WRAPPER_CLASSES}
  >
    <TabNavigationSubItem className="text-ellipsis">
      {(event.startTime && displayTime && displayTime !== " ") && <TimeTag className={classNames(
        "relative -top-px mr-2 text-[0.85rem]",
        displayTime === YESTERDAY_STRING ? "[color:unset]" : "text-slightly-intense",
      )} dateTime={event.startTime}>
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
  const isOnline = event.onlineEvent || !event.location;
  const cityName = isOnline ? "Online" : event.cityName;
  
  return <MenuItemLink
    onClick={onClick}
    to={postGetPageUrl(event)}
    className={classNames(EVENT_WRAPPER_CLASSES, "h-auto")}
  >
    <TabNavigationSubItem className="leading-[1.3rem]! text-ellipsis">
      <span>{event.title}</span>
      <div/>
      <span>
        {event.startTime && <FormatDate className="mr-1.5" date={event.startTime} format={"ddd MMM D"} tooltip={false} />}
        {cityName && <>
          <span className="text-grey-500">{"•"}</span>
          <span className="ml-1.5">{cityName}</span>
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
  const highlight = event.contentsExcerpt?.htmlExcerpt;
  return <div>
    {event.group && <div className="type-tiny-text">{event.group.name}</div>}
    <div className="font-semibold">{event.title}</div>
    <div className="mt-2 type-tiny-text italic">
      {event.onlineEvent ? "Online Event" : "Location"}
    </div>
    {!event.onlineEvent && <div>{event.location}</div>}
    <div className="mt-2 type-tiny-text italic">Time</div>
    <div>
      {event.startTime
        ? <EventTime post={event} />
        : <span>Start time TBD</span>}
    </div>
    {highlight && <React.Fragment>
        <div className={classNames("my-4 w-[25px] border-t", safeForDarkMode("border-[rgba(255,255,255,0.2)]"))} />
        <div className="mt-2 type-tiny-text italic">Description</div>
        <div dangerouslySetInnerHTML={{__html: highlight}} className="mt-2 mb-4 text-[1.1rem] max-md:hidden [&_h1]:text-[1.2rem] [&_h2]:text-[1.2rem] [&_h3]:text-[1.1rem] [&_hr]:hidden [&_img]:hidden" />
      </React.Fragment>}
  </div>
}

export default TabNavigationEventsList;


