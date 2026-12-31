import React from 'react';
import moment from 'moment';
import AlarmIcon from '@/lib/vendor/@material-ui/icons/src/Alarm';
import ContentStyles from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";

// Tells the user when they can next comment or post if they're rate limited, and a brief explanation
const RateLimitWarning = ({contentType, lastRateLimitExpiry, rateLimitMessage}: {
  contentType: 'comment' | 'post',
  lastRateLimitExpiry: Date | null,
  rateLimitMessage?: string | null,
}) => {
  const getTimeUntilNextPost = () => {
    const lastExpiry = moment(lastRateLimitExpiry)
    const now = moment()
    const diffInSeconds = lastExpiry.diff(now, 'seconds')
    const diffInMin = lastExpiry.diff(now, 'minutes')
    const diffInHours = lastExpiry.diff(now, 'hours')
    const diffInDays = lastExpiry.diff(now, 'days')
    const diffInWeeks =lastExpiry.diff(now, 'weeks')
    if (diffInSeconds < 60) {
      return `${diffInSeconds} second${diffInSeconds > 1 ? 's' : ''}`
    }
    if (diffInMin < 60) {
      return `${diffInMin} minute${diffInMin > 1 ? 's' : ''}`
    }
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''}`
    }
    if (diffInDays < 7) {
      return `${diffInDays} day${diffInDays > 1 ? 's' : ''}`
    }
    return `${diffInWeeks} week${diffInWeeks > 1 ? 's' : ''}`
  }

  const message = lastRateLimitExpiry === null
    ? `<p>You cannot ${contentType} until your restriction is lifted.</p> ${rateLimitMessage ?? ''}`
    : `<p>You can submit again in ${getTimeUntilNextPost()}.</p> ${rateLimitMessage ?? ''}`
  return <ContentStyles contentType="comment" className="flex items-center bg-warning-translucent p-3 [&_p]:mb-1.5!">
    <AlarmIcon className="mr-4 ml-2 h-6 text-grey-500" />
    <ContentItemBody dangerouslySetInnerHTML={{__html: message }}/>
  </ContentStyles>
}

export default RateLimitWarning;


