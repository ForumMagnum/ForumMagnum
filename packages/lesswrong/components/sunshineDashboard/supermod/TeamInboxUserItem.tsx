import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import minBy from 'lodash/minBy';
import uniq from 'lodash/uniq';
import FormatDate from '@/components/common/FormatDate';
import { useCurrentTime } from '@/lib/utils/TimeProvider';
import { filterNonnull } from '@/lib/utils/typeGuardUtils';
import type { TeamInboxUser } from './teamInboxThreads';

const styles = defineStyles('TeamInboxUserItem', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 20px',
    borderBottom: theme.palette.border.faint,
    cursor: 'pointer',
    transition: 'background-color 0.1s ease',
    '&:hover': {
      backgroundColor: theme.palette.grey[50],
    },
    ...theme.typography.commentStyle,
    overflow: 'hidden',
    minWidth: 0,
  },
  done: {
    '& $displayName': {
      color: theme.palette.grey[600],
      fontWeight: 400,
    },
  },
  focused: {
    borderLeft: `3px solid ${theme.palette.primary.main}`,
    paddingLeft: 17,
    backgroundColor: theme.palette.grey[100],
  },
  displayName: {
    minWidth: 0,
    fontSize: 15,
    fontWeight: 500,
    color: theme.palette.grey[900],
    marginRight: 12,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  preview: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    color: theme.palette.grey[600],
    marginRight: 12,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  tag: {
    fontSize: 11,
    padding: '1px 6px',
    marginRight: 8,
    whiteSpace: 'nowrap',
    backgroundColor: theme.palette.greyAlpha(0.08),
    color: theme.palette.greyAlpha(0.6),
  },
  appealTag: {
    backgroundColor: theme.palette.background.primaryTranslucent,
    color: theme.palette.primary.main,
  },
  date: {
    fontSize: 13,
    color: theme.palette.grey[600],
    width: 24,
    marginRight: 12,
    textAlign: 'center',
    flexShrink: 0,
  },
  waitingOverdue: {
    color: theme.palette.error.main,
  },
}));

const TeamInboxUserItem = ({ inboxUser: { user, threads }, isDone, isFocused, onOpen }: {
  inboxUser: TeamInboxUser;
  isDone: boolean;
  isFocused: boolean;
  onOpen: () => void;
}) => {
  const classes = useStyles(styles);
  const now = useCurrentTime();
  const waitingSince = minBy(filterNonnull(threads.map(({ conversation }) => conversation.moderatorReplyWaitingSince)), date => new Date(date).getTime());
  const waitingDays = waitingSince
    ? (now.getTime() - new Date(waitingSince).getTime()) / (24 * 60 * 60 * 1000)
    : 0;
  const appealStatuses = uniq(filterNonnull(threads.map(({ appeal }) => appeal?.status)));

  return (
    <div className={classNames(classes.root, { [classes.focused]: isFocused, [classes.done]: isDone })} onClick={onOpen}>
      <div className={classNames(classes.date, {
        [classes.waitingOverdue]: waitingDays > 4,
      })}>
        {waitingSince
          ? <FormatDate
              date={waitingSince}
              tooltip="Time waiting for a reply, measured from the first unanswered user message."
            />
          : '—'}
      </div>
      <div className={classes.displayName}>
        {user.displayName}
      </div>
      <div className={classes.preview}>{threads[0].conversation.latestMessage?.contents?.plaintextMainText}</div>
      {appealStatuses.map(status => <span key={status} className={classNames(classes.tag, classes.appealTag)}>Appeal {status}</span>)}
      {threads.some(({ conversation }) => conversation.awaitingModeratorReply) && <span className={classes.tag}>Awaiting reply</span>}
    </div>
  );
};

export default TeamInboxUserItem;
