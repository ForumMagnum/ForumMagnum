import React, { useMemo } from 'react';
import moment from 'moment';
import LWTooltip from '../common/LWTooltip';
import { ExpandedDate } from '../common/FormatDate';

interface FeedMarkerProps {
  timestamp: string;
  markerType?: string | null;
}

const FeedMarker = ({ timestamp, markerType }: FeedMarkerProps) => {
  const formattedLabel = useMemo(() => {
    const m = moment(timestamp);
    if (markerType === 'day') {
      return m.format('dddd, MMMM D, h:mm A');
    }
    return m.format('h:mm A');
  }, [timestamp, markerType]);

  return (
    <div className="flex w-full items-center justify-center pb-3">
      <LWTooltip title={<ExpandedDate date={timestamp} />}>
        <div className="text-[14px] font-medium tracking-[0] text-grey-600 normal-case">{formattedLabel}</div>
      </LWTooltip>
    </div>
  );
};

export default FeedMarker;
