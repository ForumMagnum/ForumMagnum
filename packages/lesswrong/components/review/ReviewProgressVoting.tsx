import React from 'react';
import { ReviewYear } from '../../lib/reviewUtils';
import { useCurrentUser } from '../common/withUser';
import CropSquareIcon from '@/lib/vendor/@material-ui/icons/src/CropSquare';
import range from 'lodash/range';
import LWTooltip from "../common/LWTooltip";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { TARGET_REVIEW_VOTING_NUM } from '@/lib/collections/reviewVotes/constants';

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

export const ReviewProgressVoting = ({reviewYear}: {
  reviewYear: ReviewYear
}) => {
  const currentUser = useCurrentUser()
  const { data } = useQuery(reviewVoteFragmentMultiQuery, {
    variables: {
      selector: { reviewVotesFromUser: { userId: currentUser?._id, year: reviewYear.toString() } },
      limit: TARGET_REVIEW_VOTING_NUM,
      enableTotal: true,
    },
    skip: !currentUser,
    notifyOnNetworkStatusChange: true,
  });

  const reviewsResults = data?.reviewVotes?.results;
  const totalCount = data?.reviewVotes?.totalCount;

  if (!reviewsResults) return null

  const totalVotes = totalCount || 0
  const uncheckedBoxes = TARGET_REVIEW_VOTING_NUM - Math.min(totalVotes, TARGET_REVIEW_VOTING_NUM)

  return <div><LWTooltip title={<div>
    <p><em>{totalVotes ? `You've voted on ${totalVotes} posts in the ${reviewYear} Review${totalVotes >= TARGET_REVIEW_VOTING_NUM ? "!" : "."}` : "You haven't voted on any posts yet."}</em></p>
    {totalVotes < TARGET_REVIEW_VOTING_NUM && <>
    <div>It'd be helpful if you voted on at least {TARGET_REVIEW_VOTING_NUM} posts. More votes from established users improves the signal/noise of the review vote. (If there weren't {TARGET_REVIEW_VOTING_NUM} posts you found longterm valuable, it's fine to vote "0").</div></>}</div>} placement="top">
  <div className="mr-1 flex items-center">
    {reviewsResults.map(review => {
      return <div className="mr-1 size-3 rotate-45 rounded-[2px] border-2 border-primary-main bg-primary-light opacity-70" key={review._id}/>
    })}
    {range(0, uncheckedBoxes).map(a => <CropSquareIcon className="w-4 rotate-45 text-grey-500" key={`${currentUser?._id}${a}`}/>) }
  </div>
</LWTooltip></div>
}

export default ReviewProgressVoting;


