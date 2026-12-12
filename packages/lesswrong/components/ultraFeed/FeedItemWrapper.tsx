import React from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '../../components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('FeedItemWrapper', (theme: ThemeType) => ({
  wrapper: {
    '&:not(:empty)': {
      marginBottom: 16,
      [breakpoints.down('sm')]: {
        marginBottom: 0,
        borderBottom: theme.palette.ultraFeed.cardSeparator,
      }
    },
  },
}));

const FeedItemWrapper = ({children, className}: {
  children: React.ReactNode,
  className?: string,
}) => {
  const classes = useStyles(styles);
  
  return (
    <div className={classNames(classes.wrapper, className)}>
      {children}
    </div>
  );
};

export default FeedItemWrapper;
