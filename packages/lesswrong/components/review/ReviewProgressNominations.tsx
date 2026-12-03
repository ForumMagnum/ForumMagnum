import React from 'react';
import { REVIEW_YEAR, ReviewYear } from '@/lib/reviewUtils';
import range from 'lodash/range';
import LWTooltip from "../common/LWTooltip";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { TARGET_NOMINATION_REVIEWS_NUM } from '@/lib/collections/reviewVotes/constants';
import { useWrittenReviewCount } from './useReviewProgressCounts';

const styles = defineStyles('ReviewProgressNominations', (theme: ThemeType) => ({
  root: {
    display: "flex",
    alignItems: "center",
    marginRight: 4
  },
  reviewIcon: {
    width: 12,
    height: 12,
    backgroundColor: theme.palette.primary.light,
    border: `1px solid ${theme.palette.primary.main}`,
    borderRadius: 2,
    marginLeft: 14,
    transform: "rotate(45deg)"
  },
  emptyReviewIcon: {
    width: 12,
    height: 12,
    border: `1px solid ${theme.palette.grey[400]}`,
    borderRadius: 2,
    marginLeft: 14,
    transform: "rotate(45deg)"
  }
}));

export const ReviewProgressNominations = ({reviewYear = REVIEW_YEAR}: {
    reviewYear: ReviewYear
  }) => {
  const classes = useStyles(styles);
    const totalReviews = useWrittenReviewCount(reviewYear)

    const checkedReviews = Math.min(totalReviews, TARGET_NOMINATION_REVIEWS_NUM)
    const uncheckedReviews = TARGET_NOMINATION_REVIEWS_NUM - checkedReviews

    const reviewsTooltip = <div>
      {totalReviews < TARGET_NOMINATION_REVIEWS_NUM && <>
        <div>It'll help if you write {TARGET_NOMINATION_REVIEWS_NUM} short reviews about why a post was valuable to you.</div>
      </>}
      <p><em>{totalReviews ? `You've written ${totalReviews} review${totalReviews !== 1 ? "s" : ""}${totalReviews >= TARGET_NOMINATION_REVIEWS_NUM ? "!" : "."}` : "You haven't written any reviews yet."}</em></p>
    </div>

    return <LWTooltip title={reviewsTooltip} placement="top">
        <div className={classes.root}>
          {range(0, checkedReviews).map(a => <div className={classes.reviewIcon} key={a}/>)}
        {range(0, uncheckedReviews).map(a => <div className={classes.emptyReviewIcon} key={a}/>) }
        </div>
      </LWTooltip>
}

export default ReviewProgressNominations;


