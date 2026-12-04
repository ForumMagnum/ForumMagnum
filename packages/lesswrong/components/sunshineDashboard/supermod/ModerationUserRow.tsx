import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';
import FormatDate from '@/components/common/FormatDate';
import FlagIcon from '@/lib/vendor/@material-ui/icons/src/Flag';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description'
import MessageIcon from '@/lib/vendor/@material-ui/icons/src/Message'
import LWTooltip from '@/components/common/LWTooltip';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('ModerationUserRow', (theme: ThemeType) => ({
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
    [breakpoints.down('sm')]: {
      flexWrap: 'wrap',
      rowGap: 4,
      padding: '10px 12px',
    },
  },
  focused: {
    borderLeft: `3px solid ${theme.palette.primary.main}`,
    paddingLeft: 17, // 20 - 3 to account for border
    backgroundColor: theme.palette.grey[100],
    [breakpoints.down('sm')]: {
      paddingLeft: 9,
    },
  },
  flagged: {
    backgroundColor: theme.palette.panelBackground.sunshineFlaggedUser,
    '&:hover': {
      backgroundColor: theme.palette.panelBackground.sunshineFlaggedUser,
    },
  },
  displayName: {
    fontSize: 15,
    fontWeight: 500,
    color: theme.palette.grey[900],
    marginRight: 12,
    width: 120,
    minWidth: 100,
    maxWidth: 120,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  age: {
    fontSize: 13,
    marginRight: 8,
    width: 32,
    textAlign: 'right',
    flexShrink: 0,
  },
  karma: {
    fontSize: 13,
    marginRight: 8,
    minWidth: 28,
    textAlign: 'right',
    flexShrink: 0,
  },
  karmaPositive: {
    color: theme.palette.primary.main,
  },
  karmaNegative: {
    color: theme.palette.error.main,
  },
  karmaLow: {
    color: theme.palette.grey[600],
  },
  createdAt: {
    fontSize: 13,
    color: theme.palette.grey[600],
    marginRight: 12,
    width: 24,
    flexShrink: 0,
  },
  icons: {
    display: 'flex',
    alignItems: 'center',
    marginRight: 12,
    width: 20,
    flexShrink: 0,
  },
  flagIcon: {
    height: 14,
    width: 14,
    color: theme.palette.error.main,
    marginLeft: 4,
  },
  contentCounts: {
    color: theme.palette.grey[600],
    display: 'flex',
    flexShrink: 0,
  },
  contentCountItem: {
    width: 36,
  },
  deemphasizedContentCountItem: {
    opacity: 0.5,
  },
  icon: {
    height: 13,
    width: 13,
    marginRight: 3,
    color: theme.palette.grey[500],
    position: "relative",
    top: 3
  },
  contextualInfo: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    marginRight: 12,
    [breakpoints.down('sm')]: {
      flexBasis: '100%',
      marginRight: 0,
    },
  },
}));

/** One user in a moderation list, with the stats moderators scan for */
const ModerationUserRow = ({
  user,
  age,
  badges,
  isFocused,
  onOpen,
  children,
}: {
  user: SunshineUsersList;
  /** How long the user has been waiting on moderators */
  age: React.ReactNode;
  badges: React.ReactNode;
  isFocused: boolean;
  onOpen: () => void;
  /** Shown in the remaining width */
  children: React.ReactNode;
}) => {
  const classes = useStyles(styles);

  const karma = user.karma;
  const karmaClass = karma < 0 ? classes.karmaNegative : karma < 10 ? classes.karmaLow : classes.karmaPositive;

  return (
    <div
      className={classNames(classes.root, {
        [classes.focused]: isFocused,
        [classes.flagged]: user.sunshineFlagged,
      })}
      onClick={onOpen}
    >
      <div className={classes.displayName}>
        {user.displayName}
      </div>
      {/* Rendered even when empty, to keep the columns aligned */}
      <div className={classes.age}>
        {age}
      </div>
      <div className={classNames(classes.karma, karmaClass)}>
        {karma}
      </div>
      <div className={classes.createdAt}>
        <FormatDate date={user.createdAt} />
      </div>
      <div className={classes.contentCounts}>
        {/* The tooltip's wrapper is the flex item, so it carries the column width */}
        <LWTooltip
          title="Posts awaiting review"
          placement="top"
          className={classNames(classes.contentCountItem, !user.pendingPostCount && classes.deemphasizedContentCountItem)}
        >
          <DescriptionIcon className={classes.icon} />
          {user.pendingPostCount ?? 0}
        </LWTooltip>
        <LWTooltip
          title="Comments awaiting review"
          placement="top"
          className={classNames(classes.contentCountItem, !user.pendingCommentCount && classes.deemphasizedContentCountItem)}
        >
          <MessageIcon className={classes.icon} />
          {user.pendingCommentCount ?? 0}
        </LWTooltip>
      </div>
      <div className={classes.icons}>
        {user.sunshineFlagged && <FlagIcon className={classes.flagIcon} />}
      </div>
      {badges}
      <div className={classes.contextualInfo}>
        {children}
      </div>
    </div>
  );
};

export default ModerationUserRow;
