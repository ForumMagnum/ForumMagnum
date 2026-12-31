import React from 'react';
import { useLocation } from '../../lib/routeUtil';
import { getReviewYearFromString, reviewYears, ReviewYear, REVIEW_YEAR } from '../../lib/reviewUtils';
import { Link } from '../../lib/reactRouterWrapper';
import classNames from 'classnames';
import SingleColumnSection from "../common/SingleColumnSection";
import ReviewsList from "./ReviewsList";

export const ReviewsPage = ({reviewYear}: {reviewYear?: ReviewYear}) => {
  const { params } = useLocation()

  if (params.year !== 'all') {
    reviewYear = getReviewYearFromString(params.year)
  }

  const defaultSort = reviewYear === REVIEW_YEAR ? 'new' : 'top'

  return <SingleColumnSection>
    <div className="flex flex-wrap gap-3.5 bg-translucent-background p-4">
      {[...reviewYears].map(year => <Link className={classNames(
        "mr-3.5 type-body2 text-[18.2px] hover:opacity-50",
        year === reviewYear ? "text-grey-900" : "text-grey-500",
      )} to={`/reviews/${year}`} key={year}>
        {year}
      </Link>)}
    </div>
    <ReviewsList reviewYear={reviewYear ?? undefined} title={`Reviews ${reviewYear ?? "(All Years)"}`} defaultSort={defaultSort}/>
  </SingleColumnSection>;
}

export default ReviewsPage;


