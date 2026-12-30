import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { useCurrentTime } from '../../../lib/utils/timeUtil';
import { commentIsHiddenPendingReview } from '../../../lib/collections/comments/helpers';
import moment from 'moment';
import CalendarDate from "../../common/CalendarDate";
import MetaInfo from "../../common/MetaInfo";

const CommentBottomCaveats = ({comment}: {
  comment: CommentsList,
}) => {
  const { forumType } = useForumType();
  const now = useCurrentTime();
  const blockedReplies = comment.repliesBlockedUntil && new Date(comment.repliesBlockedUntil) > now;
  
  // If replies are blocked for a duration >100y, just say "blocked" and don't mention an expiration date
  const blockDurationYrs: number|null = blockedReplies
    ? moment(comment.repliesBlockedUntil).diff(now, 'years')
    : null;
  const blockIsForever = blockDurationYrs && blockDurationYrs>=100;
  
  return <>
    { blockedReplies &&
      <div className="px-0 py-[5px]">
        A moderator has deactivated replies on this comment{" "}
        {!blockIsForever && comment.repliesBlockedUntil && <>until <CalendarDate date={comment.repliesBlockedUntil}/></>}
      </div>
    }
    {comment.retracted
      && <MetaInfo className="grow">
        [This comment is no longer endorsed by its author]
      </MetaInfo>
    }
    {commentIsHiddenPendingReview(comment, forumType) && !comment.rejected
      && <MetaInfo className="grow">
        [This comment will not be visible to other users until the moderation team has reviewed it.]
      </MetaInfo>
    }
  </>
}

export default CommentBottomCaveats;


