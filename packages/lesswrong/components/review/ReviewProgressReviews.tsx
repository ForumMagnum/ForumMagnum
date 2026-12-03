import React from 'react';
import { ReviewYear } from '../../lib/reviewUtils';
import { useCurrentUser } from '../common/withUser';
import CheckBoxOutlineBlankIcon from '@/lib/vendor/@material-ui/icons/src/CheckBoxOutlineBlank';
import CheckBoxTwoToneIcon from '@/lib/vendor/@material-ui/icons/src/CheckBoxTwoTone';
import range from 'lodash/range';
import LWTooltip from "../common/LWTooltip";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { HIGHLIGHTED_REVIEW_MIN_KARMA, TARGET_REVIEWS_NUM } from '@/lib/collections/reviewVotes/constants';
import { useWrittenReviewCount } from './useReviewProgressCounts';

const styles = defineStyles('ReviewProgressReviews', (theme: ThemeType) => ({
  root: {
    display: "flex",
    alignItems: "center",
  },
  text: {
    ...theme.typography.body2,
    marginLeft: 10,
    color: theme.palette.grey[600],
    fontSize: "1rem"
  },
  icon: {
    width: 20,
    color: theme.palette.grey[500]
  },
  filledIcon: {
    width: 20,
    color: theme.palette.grey[600],
  },
  extraIcon: {
    width: 22,
    color: theme.palette.primary.light,
  },
  highlightedIcon: {
    color: theme.palette.primary.main,
  }
}));

export const ReviewProgressReviews = ({reviewYear}: {
  reviewYear: ReviewYear
}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser()
  const totalReviews = useWrittenReviewCount(reviewYear)
  const totalHighlightedReviews = useWrittenReviewCount(reviewYear, HIGHLIGHTED_REVIEW_MIN_KARMA)

  if (!currentUser) return null

  const reviewCountMessage = totalHighlightedReviews ? `(${totalHighlightedReviews} of your reviews got ${HIGHLIGHTED_REVIEW_MIN_KARMA}+ karma)` : `(None with ${HIGHLIGHTED_REVIEW_MIN_KARMA}+ karma yet)`

  const checkedBoxes = Math.min(totalReviews, TARGET_REVIEWS_NUM)
  const uncheckedBoxes = TARGET_REVIEWS_NUM - checkedBoxes

  return <LWTooltip title={<div>
      {totalReviews < TARGET_REVIEWS_NUM &&
      <div>Help inform voters by writing {TARGET_REVIEWS_NUM} reviews. Reviews with {HIGHLIGHTED_REVIEW_MIN_KARMA}+ karma will appear on the Best of LessWrong page.</div>}
      <p><em>{totalReviews ? `You've written ${totalReviews} review${totalReviews === 1 ? "" : "s"}${totalReviews >= TARGET_REVIEWS_NUM ? "!" : "."} ${reviewCountMessage}` : "You haven't written any reviews yet."}</em></p>
    </div>} placement="top">
    <div className={classes.root}>
      {range(0, checkedBoxes).map(i => <CheckBoxTwoToneIcon className={classes.filledIcon} key={i}/>)}
      {range(0, uncheckedBoxes).map(i => <CheckBoxOutlineBlankIcon className={classes.icon} key={i}/>) }
    </div>
  </LWTooltip>
}

export default ReviewProgressReviews;



