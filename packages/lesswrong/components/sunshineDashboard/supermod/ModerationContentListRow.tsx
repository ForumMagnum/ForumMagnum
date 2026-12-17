import React from 'react';
import classNames from 'classnames';
import ForumIcon, { type ForumIconName } from '@/components/common/ForumIcon';
import FormatDate from '@/components/common/FormatDate';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('ModerationContentListRow', (theme: ThemeType) => ({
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
  focused: {
    borderLeft: `3px solid ${theme.palette.primary.main}`,
    paddingLeft: 17,
    backgroundColor: theme.palette.grey[100],
  },
  icon: {
    height: 14,
    width: 14,
    color: theme.palette.grey[500],
    flexShrink: 0,
    marginRight: 12,
  },
  date: {
    fontSize: 13,
    color: theme.palette.grey[600],
    marginRight: 8,
    minWidth: 24,
    flexShrink: 0,
  },
  preview: {
    flex: 1,
    minWidth: 100,
    overflow: 'hidden',
  },
  title: {
    fontSize: 14,
    fontWeight: 500,
    color: theme.palette.grey[900],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    marginBottom: 2,
  },
  text: {
    fontSize: 13,
    color: theme.palette.grey[600],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  status: {
    fontSize: 11,
    padding: '2px 6px',
    borderRadius: 3,
    marginLeft: 8,
    textTransform: 'uppercase',
    fontWeight: 600,
    flexShrink: 0,
    whiteSpace: 'nowrap',
    backgroundColor: theme.palette.grey[200],
    color: theme.palette.grey[700],
  },
}));

/** A row in a moderated user's content list, for content that isn't a post or comment. */
const ModerationContentListRow = ({ icon, date, title, text, status, isFocused, onOpen }: {
  icon: ForumIconName;
  date: Date | string;
  title: string;
  text: string;
  status: string;
  isFocused: boolean;
  onOpen: () => void;
}) => {
  const classes = useStyles(styles);

  return <div className={classNames(classes.root, { [classes.focused]: isFocused })} onClick={onOpen}>
    <ForumIcon icon={icon} className={classes.icon} />
    <div className={classes.date}><FormatDate date={date} /></div>
    <div className={classes.preview}>
      <div className={classes.title}>{title}</div>
      <div className={classes.text}>{text}</div>
    </div>
    <div className={classes.status}>{status}</div>
  </div>;
};

export default ModerationContentListRow;
