import React from 'react';
import { useLocation } from '../../lib/routeUtil';
import { getReviewShortTitle, getReviewYearFromString } from '../../lib/reviewUtils';
import { HEADER_SUBTITLE_CLASSES } from '../common/HeaderSubtitle';
import { Link } from '../../lib/reactRouterWrapper';

export const ReviewHeaderTitle = () => {
  const { params } = useLocation()
  const reviewYear = getReviewYearFromString(params.year)
  return <div className={HEADER_SUBTITLE_CLASSES}>
    <Link to={`/reviewVoting/${reviewYear}`}>{getReviewShortTitle(reviewYear)} Dashboard</Link>
  </div>;
}

export default ReviewHeaderTitle;


