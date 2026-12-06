import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import minBy from 'lodash/minBy';
import uniq from 'lodash/uniq';
import FormatDate from '@/components/common/FormatDate';
import { useCurrentTime } from '@/lib/utils/TimeProvider';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import ModerationUserRow from './ModerationUserRow';
import ModerationUserRowPreview from './ModerationUserRowPreview';
import type { TeamInboxUser } from './teamInboxThreads';

const styles = defineStyles('TeamInboxUserItem', (theme: ThemeType) => ({
  waiting: {
    color: theme.palette.grey[600],
  },
  waitingOverdue: {
    color: theme.palette.error.main,
  },
  tag: {
    fontSize: 11,
    padding: '1px 6px',
    marginRight: 8,
    flexShrink: 0,
    whiteSpace: 'nowrap',
    backgroundColor: theme.palette.greyAlpha(0.08),
    color: theme.palette.greyAlpha(0.6),
  },
  appealTag: {
    backgroundColor: theme.palette.background.primaryTranslucent,
    color: theme.palette.primary.main,
  },
}));

const OVERDUE_DAYS = 4;

const TeamInboxUserItem = ({ inboxUser, isFocused, onOpen }: {
  inboxUser: TeamInboxUser;
  isFocused: boolean;
  onOpen: () => void;
}) => {
  const classes = useStyles(styles);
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
      age={<span className={classNames(classes.waiting, { [classes.waitingOverdue]: waitingDays > OVERDUE_DAYS })}>
        {waitingSince
          ? <FormatDate
              date={waitingSince}
              tooltip="Time waiting for a reply, measured from the first unanswered user message."
            />
          : '—'}
      </span>}
      badges={<>
        {appealStatuses.map(status => <span key={status} className={classNames(classes.tag, classes.appealTag)}>Appeal {status}</span>)}
        {awaitingReply && <span className={classes.tag}>Awaiting reply</span>}
      </>}
      isFocused={isFocused}
      onOpen={onOpen}
    >
      <ModerationUserRowPreview title={title} text={latestMessage?.contents?.plaintextMainText} />
    </ModerationUserRow>
  );
};

export default TeamInboxUserItem;
