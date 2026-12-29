import React from 'react';
import { defineStyles, useStyles } from '../../components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('FeedItemWrapper', (theme: ThemeType) => ({
  wrapper: {
    '&:not(:empty)': {
      marginBottom: 16,
      [breakpoints.down('sm')]: {
        marginBottom: 0,
        borderBottom: `12px solid ${theme.palette.greyAlpha(theme.dark ? 0.15 : 0.005)}`,
      }
    },
  },
}));

const FeedItemWrapper = ({children}: {
  children: React.ReactNode
}) => {
  const classes = useStyles(styles);
  
  return (
    <div className={classes.wrapper}>
      {children}
    </div>
  );
};

export default FeedItemWrapper;
