import React, { useMemo } from 'react';
import moment from 'moment';
import { defineStyles, useStyles } from '../hooks/useStyles';
import LWTooltip from '../common/LWTooltip';
import { ExpandedDate } from '../common/FormatDate';
import { breakpoints } from '@/lib/breakpoints';

const styles = defineStyles('FeedMarker', (theme: ThemeType) => ({
  root: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    columnGap: 14,
    paddingTop: 4,
    paddingBottom: 18,
    '&::before, &::after': {
      content: '""',
      flex: 1,
      height: 1,
      backgroundColor: theme.palette.greyAlpha(0.15),
    },
    [breakpoints.down('sm')]: {
      paddingTop: 14,
      paddingBottom: 14,
      paddingLeft: 20,
      paddingRight: 20,
    },
  },
  label: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    color: theme.palette.grey[600],
    whiteSpace: 'nowrap',
  },
}));

interface FeedMarkerProps {
  timestamp: string;
  markerType?: string | null;
}

const FeedMarker = ({ timestamp, markerType }: FeedMarkerProps) => {
  const classes = useStyles(styles);
  const formattedLabel = useMemo(() => {
    const m = moment(timestamp);
    if (markerType === 'day') {
      return m.format('dddd, MMMM D');
    }
    return m.format('h:mm A');
  }, [timestamp, markerType]);

  return (
    <div className={classes.root}>
      <LWTooltip title={<ExpandedDate date={timestamp} />}>
        <div className={classes.label}>{formattedLabel}</div>
      </LWTooltip>
    </div>
  );
};

export default FeedMarker;
