import Button from '@/lib/vendor/@material-ui/core/src/Button';
import OpenInNewIcon from '@/lib/vendor/@material-ui/icons/src/OpenInNew';
import WebIcon from '@/lib/vendor/@material-ui/icons/src/Web';
import ForumIcon from '@/lib/vendor/@material-ui/icons/src/Forum';
import CreateIcon from '@/lib/vendor/@material-ui/icons/src/Create';
import PeopleIcon from '@/lib/vendor/@material-ui/icons/src/People';
import LaptopIcon from '@/lib/vendor/@material-ui/icons/src/LaptopMac';
import ViewListIcon from '@/lib/vendor/@material-ui/icons/src/ViewList';
import ClockIcon from '@/lib/vendor/@material-ui/icons/src/AccessTime';
import LocationIcon from '@/lib/vendor/@material-ui/icons/src/LocationOn'
import MailIcon from '@/lib/vendor/@material-ui/icons/src/MailOutline'
import LocalActivityIcon from '@/lib/vendor/@material-ui/icons/src/LocalActivity';
import moment from '../../../lib/moment-timezone';
import React from 'react'
import classNames from 'classnames';
import { useTracking } from '../../../lib/analyticsEvents';
import { useCurrentTime } from '../../../lib/utils/timeUtil';
import { Typography } from "../../common/Typography";
import EventTime from "../../localGroups/EventTime";
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import dynamic from 'next/dynamic';

const SmallMapPreview = dynamic(() => import("../../localGroups/SmallMapPreview"), { loading: () => null });

const PostsPageEventData = ({post}: {
  post: PostsList,
}) => {
  const now = moment(useCurrentTime())
  const {captureEvent} = useTracking()
  
  const { location, contactInfo, onlineEvent, eventRegistrationLink, joinEventLink, eventType } = post
  
  // event location - for online events, attempt to show the meeting link
  let locationNode = location && <div>
    <a className="text-primary-main" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`}>
      {location}
    </a>
  </div>
  if (onlineEvent) {
    locationNode = joinEventLink ? <a
      className="block max-w-[400px] truncate text-primary-main"
      href={joinEventLink}
      title={joinEventLink}
      target="_blank" rel="noopener noreferrer">
        {joinEventLink}
    </a> : <div>Online Event</div>
  }
  
  // if this event was labelled with an event type, display it
  const eventTypeIcons = {
    presentation: WebIcon,
    discussion: ForumIcon,
    workshop: CreateIcon,
    social: PeopleIcon,
    coworking: LaptopIcon,
    course: ViewListIcon,
    conference: LocalActivityIcon
  }

  type EventTypeIcons = typeof eventTypeIcons;

  const eventTypeNode = (Icon: EventTypeIcons[keyof EventTypeIcons], text: string) => <div className={classNames(
    "mt-3 flex items-center text-[12px] tracking-[0.2px]",
    safeForDarkMode("text-[#c0a688]"),
  )}>
    <Icon className="mr-1.5 text-[16px]" /> {text.toUpperCase()}
  </div>
  
  // determine if it's currently before, during, or after the event
  const inTenMinutes = now.add(10, 'minutes')
  const beforeEvent = post.startTime && moment(post.startTime).isAfter(inTenMinutes)
  
  const twoHoursAgo = now.subtract(2, 'hours')
  const afterEvent = (post.endTime && moment(post.endTime).isBefore(now)) ||
    (!post.endTime && post.startTime && moment(post.startTime).isBefore(twoHoursAgo))

  const duringEvent = post.startTime && !beforeEvent && !afterEvent

  // before the event starts, the "Join Event" button is disabled
  let eventCTA = joinEventLink && <Button variant="contained" color="primary" href={joinEventLink} disabled>
    Join Event
  </Button>
  
  // if the event has a registration link, display that instead
  if (beforeEvent && eventRegistrationLink) {
    eventCTA = <Button
      variant="contained" color="primary"
      href={eventRegistrationLink}
      onClick={() => captureEvent("eventRegistrationLinkClick")}
      target="_blank" rel="noopener noreferrer"
    >
      Register <OpenInNewIcon className="-mt-0.5 ml-1.5 text-[15px]" />
    </Button>
  }
  // if the event is soon/now, enable the "Join Event" button
  else if (duringEvent) {
    eventCTA = joinEventLink && <Button
      variant="contained" color="primary"
      href={joinEventLink}
      onClick={() => captureEvent("joinEventLinkClick")}
      target="_blank" rel="noopener noreferrer"
    >
      Join Event
    </Button>
  }
  // if the event is over, disable the "Join Event" button and show "Event Ended"
  else if (afterEvent) {
    eventCTA = joinEventLink && <Button variant="contained" color="primary" href={joinEventLink} disabled>
      Event Ended
    </Button>
  }
  
  // if we have no other CTA, then link to the FB or Meetup event page
  if (!eventCTA && post.facebookLink) {
    eventCTA = <Button
      variant={afterEvent ? "outlined" : "contained"} color="primary"
      href={post.facebookLink}
      onClick={() => captureEvent("facebookEventBtnClick")}
      target="_blank" rel="noopener noreferrer"
      className="text-[12px] normal-case"
    >
      See event on Facebook <OpenInNewIcon className="ml-1.5 text-[15px]" />
    </Button>
  } else if (!eventCTA && post.meetupLink) {
    eventCTA = <Button
      variant={afterEvent ? "outlined" : "contained"} color="primary"
      href={post.meetupLink}
      onClick={() => captureEvent("meetupEventBtnClick")}
      target="_blank" rel="noopener noreferrer"
      className="text-[12px] normal-case"
    >
      See event on Meetup <OpenInNewIcon className="ml-1.5 text-[15px]" />
    </Button>
  }
  
  return <Typography variant="body2" className="mt-4 flex justify-between type-post font-sans text-dim max-sm:block">
      <div>
        <div className="flex gap-x-2">
          <div className="pt-0.5"><ClockIcon className="text-[16px]" /></div>
          <EventTime post={post} dense={false} />
        </div>
        <div className="flex gap-x-2">
          <div className="pt-0.5"><LocationIcon className="text-[16px]" /></div>
          {locationNode}
        </div>
        {contactInfo && <div className="flex gap-x-2">
          <div className="pt-0.5"><MailIcon className="text-[16px]" /></div>
          <div>{contactInfo}</div>
        </div>}
        
        { eventType && (eventType in eventTypeIcons) && eventTypeNode(eventTypeIcons[eventType as keyof EventTypeIcons], eventType) }
        {eventCTA && post.startTime && !post.onlineEvent && <div className="mt-5">
          {eventCTA}
        </div>}
      </div>
      {eventCTA && post.startTime && post.onlineEvent && <div className="mx-6 my-0 flex-none max-sm:mt-5 max-sm:mr-0 max-sm:ml-3">
        {eventCTA}
      </div>}
      {!post.onlineEvent && <div className="ml-2.5 w-[300px] flex-none max-sm:mt-5 max-sm:ml-0">
        <SmallMapPreview post={post} />
      </div>}
  </Typography>
}

export default PostsPageEventData;


