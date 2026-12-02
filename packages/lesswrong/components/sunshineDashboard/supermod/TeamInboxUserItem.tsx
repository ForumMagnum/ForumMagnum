import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import minBy from 'lodash/minBy';
import uniqBy from 'lodash/uniqBy';
import FormatDate from '@/components/common/FormatDate';
import { useCurrentTime } from '@/lib/utils/TimeProvider';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import ModerationUserRow from './ModerationUserRow';
import type { TeamInboxThread, TeamInboxUser } from './teamInboxThreads';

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
  messagePreview: {
    display: 'flex',
    flexDirection: 'row',
    gap: 8,
  },
  conversationTitle: {
    fontSize: 14,
    whiteSpace: 'nowrap',
  },
  messageText: {
    fontSize: 13,
    color: theme.palette.grey[600],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
}));

const OVERDUE_DAYS = 4;

interface ThreadTag {
  label: string;
  isAppeal: boolean;
}

function getThreadTags({ conversation, appeal }: TeamInboxThread): ThreadTag[] {
  return [
    ...(appeal ? [{ label: `Appeal ${appeal.status}`, isAppeal: true }] : []),
    ...(conversation.awaitingModeratorReply ? [{ label: 'Awaiting reply', isAppeal: false }] : []),
  ];
}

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
  const tags = uniqBy(threads.flatMap(getThreadTags), tag => tag.label);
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
      badges={tags.map(tag => <span key={tag.label} className={classNames(classes.tag, { [classes.appealTag]: tag.isAppeal })}>
        {tag.label}
      </span>)}
      isFocused={isFocused}
      onOpen={onOpen}
    >
      <div className={classes.messagePreview}>
        {title && <div className={classes.conversationTitle}>{title}</div>}
        <div className={classes.messageText}>{latestMessage?.contents?.plaintextMainText}</div>
      </div>
    </ModerationUserRow>
  );
};

export default TeamInboxUserItem;
