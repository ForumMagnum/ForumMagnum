import React from 'react';
import classNames from 'classnames';
import minBy from 'lodash/minBy';
import uniq from 'lodash/uniq';
import FormatDate from '@/components/common/FormatDate';
import { useCurrentTime } from '@/lib/utils/TimeProvider';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import ModerationUserRow from './ModerationUserRow';
import ModerationUserRowPreview from './ModerationUserRowPreview';
import type { TeamInboxUser } from './teamInboxThreads';

const TAG_CLASSES = "mr-2 shrink-0 px-1.5 py-px text-[11px] whitespace-nowrap";

const OVERDUE_DAYS = 4;

const TeamInboxUserItem = ({ inboxUser, isFocused, onOpen }: {
  inboxUser: TeamInboxUser;
  isFocused: boolean;
  onOpen: () => void;
}) => {
  const now = useCurrentTime();
  const { user, threads } = inboxUser;
  const waitingSince = minBy(
    filterNonnull(threads.map(({ conversation }) => conversation.moderatorReplyWaitingSince)),
    date => new Date(date).getTime(),
  );
  const waitingDays = waitingSince
    ? (now.getTime() - new Date(waitingSince).getTime()) / (24 * 60 * 60 * 1000)
    : 0;
  const appealStatuses = uniq(filterNonnull(threads.map(({ appeal }) => appeal?.status)));
  const awaitingReply = threads.some(({ conversation }) => conversation.awaitingModeratorReply);
  const { title, latestMessage } = threads[0].conversation;

  return (
    <ModerationUserRow
      user={user}
      age={<span className={waitingDays > OVERDUE_DAYS ? "text-error-main" : "text-grey-600"}>
        {waitingSince
          ? <FormatDate
              date={waitingSince}
              tooltip="Time waiting for a reply, measured from the first unanswered user message."
            />
          : '—'}
      </span>}
      badges={<>
        {appealStatuses.map(status => <span key={status} className={classNames(
          TAG_CLASSES,
          "bg-primary-translucent text-primary-main",
        )}>Appeal {status}</span>)}
        {awaitingReply && <span className={classNames(TAG_CLASSES, "bg-grey-alpha/8 text-grey-alpha/60")}>Awaiting reply</span>}
      </>}
      isFocused={isFocused}
      onOpen={onOpen}
    >
      <ModerationUserRowPreview title={title} text={latestMessage?.contents?.plaintextMainText} />
    </ModerationUserRow>
  );
};

export default TeamInboxUserItem;
