import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('ModerationUserRowPreview', (theme: ThemeType) => ({
  root: {
    display: 'flex',
    flexDirection: 'row',
    gap: 8,
  },
  title: {
    fontSize: 14,
    whiteSpace: 'nowrap',
  },
  text: {
    fontSize: 13,
    color: theme.palette.grey[600],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
}));

const ModerationUserRowPreview = ({title, text}: {title?: string | null, text: string | undefined}) => {
  const classes = useStyles(styles);
  return <div className={classes.root}>
    {title && <div className={classes.title}>{title}</div>}
    <div className={classes.text}>{text}</div>
  </div>
}

export default ModerationUserRowPreview;
