import React from 'react';
import { REVIEW_YEAR, ReviewYear } from '@/lib/reviewUtils';
import { useCurrentUser } from '@/components/common/withUser';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import range from 'lodash/range';
import LWTooltip from "../common/LWTooltip";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const CommentsListWithParentMetadataMultiQuery = gql(`
  query multiCommentReviewProgressNominationsQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsListWithParentMetadata
      }
      totalCount
    }
  }
`);

export function useWrittenReviewCount(reviewYear: ReviewYear, minimumKarma?: number) {
  const currentUser = useCurrentUser();
  const { data } = useQuery(CommentsListWithParentMetadataMultiQuery, {
    variables: {
      selector: { reviews: { userId: currentUser?._id, reviewYear, minimumKarma } },
      limit: 1,
      enableTotal: true,
    },
    skip: !currentUser,
    notifyOnNetworkStatusChange: true,
  });
  return currentUser ? data?.comments?.totalCount : 0;
}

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

const TARGET_REVIEWS_NUM = 2

export const ReviewProgressNominations = ({reviewYear = REVIEW_YEAR}: {reviewYear: ReviewYear}) => {
  const classes = useStyles(styles);
  const totalReviews = useWrittenReviewCount(reviewYear) ?? 0;
  const reviewsTooltip = <div>
    {totalReviews < TARGET_REVIEWS_NUM && <div>It'll help if you write {TARGET_REVIEWS_NUM} short reviews about why a post was valuable to you.</div>}
    <p><em>{totalReviews ? `You've written ${totalReviews} review${totalReviews !== 1 ? "s" : ""}${totalReviews >= TARGET_REVIEWS_NUM ? "!" : "."}` : "You haven't written any reviews yet."}</em></p>
  </div>;

  return <LWTooltip title={reviewsTooltip} placement="top">
    <div className={classes.root}>
      {range(TARGET_REVIEWS_NUM).map(i => <div key={i} className={i < totalReviews ? classes.reviewIcon : classes.emptyReviewIcon} />)}
    </div>
  </LWTooltip>;
};

export default ReviewProgressNominations;
