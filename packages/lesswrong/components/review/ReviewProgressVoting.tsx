import React from 'react';
import { ReviewYear } from '../../lib/reviewUtils';
import { useCurrentUser } from '../common/withUser';
import CropSquareIcon from '@/lib/vendor/@material-ui/icons/src/CropSquare';
import range from 'lodash/range';
import LWTooltip from "../common/LWTooltip";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { TARGET_REVIEW_VOTING_NUM } from '@/lib/collections/reviewVotes/constants';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const reviewVoteFragmentMultiQuery = gql(`
  query multiReviewVoteReviewProgressVotingQuery($selector: ReviewVoteSelector, $limit: Int, $enableTotal: Boolean) {
    reviewVotes(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...reviewVoteFragment
      }
      totalCount
    }
  }
`);

export function useReviewVoteCount(reviewYear: ReviewYear) {
  const currentUser = useCurrentUser();
  const { data } = useQuery(reviewVoteFragmentMultiQuery, {
    variables: {
      selector: { reviewVotesFromUser: { userId: currentUser?._id, year: reviewYear.toString() } },
      limit: 1,
      enableTotal: true,
    },
    skip: !currentUser,
  });
  return data?.reviewVotes?.totalCount ?? 0;
}

const styles = defineStyles('ReviewProgressVoting', (theme: ThemeType) => ({
  root: {
    display: "flex",
    alignItems: "center",
    marginRight: 4
  },
  icon: {
    width: 16,
    color: theme.palette.grey[500],
    transform: "rotate(45deg)",
  },
  filledIcon: {
    width: 12,
    height: 12,
    marginRight: 4,
    border: theme.palette.border.intense,
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.primary.light,
    opacity: .7,
    transform: "rotate(45deg)",
    borderRadius: 2
  },
}));

export const ReviewProgressVoting = ({reviewYear}: {
  reviewYear: ReviewYear
}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser()
  const totalVotes = useReviewVoteCount(reviewYear)

  if (!currentUser) return null

  const checkedBoxes = Math.min(totalVotes, TARGET_REVIEW_VOTING_NUM)
  const uncheckedBoxes = TARGET_REVIEW_VOTING_NUM - checkedBoxes

  return <div><LWTooltip title={<div>
    <p><em>{totalVotes ? `You've voted on ${totalVotes} posts in the ${reviewYear} Review${totalVotes >= TARGET_REVIEW_VOTING_NUM ? "!" : "."}` : "You haven't voted on any posts yet."}</em></p>
    {totalVotes < TARGET_REVIEW_VOTING_NUM && <>
    <div>It'd be helpful if you voted on at least {TARGET_REVIEW_VOTING_NUM} posts. More votes from established users improves the signal/noise of the review vote. (If there weren't {TARGET_REVIEW_VOTING_NUM} posts you found longterm valuable, it's fine to vote "0").</div></>}</div>} placement="top">
  <div className={classes.root}>
    {range(0, checkedBoxes).map(a => <div className={classes.filledIcon} key={a}/>)}
    {range(0, uncheckedBoxes).map(a => <CropSquareIcon className={classes.icon} key={a}/>)}
  </div>
</LWTooltip></div>
}

export default ReviewProgressVoting;



