import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '../hooks/useStyles';

export const styles = defineStyles("DialogContent", (theme) => ({
  /* Styles applied to the root element. */
  root: {
    flex: '1 1 auto',
    overflowY: 'auto',
    WebkitOverflowScrolling: 'touch', // Add iOS momentum scrolling.
    padding: '0 24px 24px',
    '&:first-child': {
      paddingTop: 24,
    },
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: theme.isLW ? 15.08 : "inherit",
    lineHeight: theme.isLW ? "1.5em" : "inherit",
  },
}), {stylePriority: -1});

export function DialogContent(props: {
  className?: string,
  children: React.ReactNode,
}) {
  const classes = useStyles(styles);
  const { children, className } = props;

  return (
    <div className={classNames(classes.root, className)}>
      {children}
    </div>
  );
}

