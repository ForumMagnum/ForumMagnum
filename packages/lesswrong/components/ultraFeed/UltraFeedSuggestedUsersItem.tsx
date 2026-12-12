import React from 'react';
import { defineStyles, useStyles } from '../hooks/useStyles';
import FeedItemWrapper from './FeedItemWrapper';
import SuggestedFeedSubscriptions from '../subscriptions/SuggestedFeedSubscriptions';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('UltraFeedSuggestedUsersItem', (theme: ThemeType) => ({
  root: {
    borderTop: `1px solid ${theme.palette.greyAlpha(0.15)}`,
    borderBottom: `1px solid ${theme.palette.greyAlpha(0.15)}`,
    '& .SuggestedFeedSubscriptions-root': {
      paddingTop: 12,
      paddingBottom: 10,
      marginBottom: 0,
    },
    '& .SuggestedFeedSubscriptions-titleRow': {
      alignItems: 'center',
      marginBottom: 8,
    },
    '& .SuggestedFeedSubscriptions-sectionTitle': {
      fontFamily: theme.palette.fonts.sansSerifStack,
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: '0.09em',
      textTransform: 'uppercase',
      lineHeight: '16px',
      color: theme.palette.grey[600],
    },
    [breakpoints.down('sm')]: {
      borderTop: 'none',
      paddingLeft: 12,
      paddingRight: 12,
    },
  },
}));

const UltraFeedSuggestedUsersItem = ({ suggestedUsers }: {
  suggestedUsers: UsersMinimumInfo[],
}) => {
  const classes = useStyles(styles);

  return (
    <FeedItemWrapper className={classes.root}>
      <SuggestedFeedSubscriptions suggestedUsers={suggestedUsers} />
    </FeedItemWrapper>
  );
};

export default UltraFeedSuggestedUsersItem;
