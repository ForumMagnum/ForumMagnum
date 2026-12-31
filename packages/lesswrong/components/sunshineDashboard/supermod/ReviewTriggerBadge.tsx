import React from 'react';
import classNames from 'classnames';

const ReviewTriggerBadge = ({ badge, stale, fallback }: {
  badge: React.ReactNode,
  stale?: boolean,
  fallback?: boolean
}) => {
  return (
    <div className={classNames(
      "mr-2 shrink-0 rounded-sm bg-grey-200 px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-grey-700 uppercase",
      (stale || fallback) && "opacity-50",
    )}>
      {badge}
      {fallback && ' (fallback)'}
    </div>
  )
}

export default ReviewTriggerBadge;
