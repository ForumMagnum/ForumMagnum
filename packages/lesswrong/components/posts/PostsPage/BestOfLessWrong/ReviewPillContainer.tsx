import React from 'react';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import { HashLink } from '@/components/common/HashLink';
import UsersName from "../../../users/UsersName";
import CommentBody from "../../../comments/CommentsItem/CommentBody";
import SmallSideVote from "../../../votes/SmallSideVote";
import LWTooltip from "../../../common/LWTooltip";
import UsersNameDisplay from "../../../users/UsersNameDisplay";
import { useQuery } from "@/lib/crud/useQuery";
import { lowPriorityContext } from "@/lib/apollo/batchContexts";
import { ReviewPillCommentsQuery } from "../../queries";

const ReviewPreview = ({review}: {review: CommentsList}) => {
  return <div className="min-h-0 pt-2">
    <div className="mx-auto max-h-full w-[650px] max-w-[70vw] scrollbar-none overflow-y-scroll rounded-sm border border-(color:--lw-background-color-panel-review-gold) bg-page-active-area-background p-2 text-left whitespace-normal type-content-numerals transition-opacity duration-200 ease-in-out [&::-webkit-scrollbar]:hidden">
      <div className="flex items-center gap-2 type-body2">
        <div className="-ml-[3px]"><UsersName user={review.user} /></div>
        <SmallSideVote document={review} collectionName="Comments" />
        <span className="text-[1rem] text-primary-dark italic">Review for {review.reviewingForReview} Review</span>
      </div>
      <div>
        <CommentBody comment={review} />
      </div>
    </div>
  </div>
}

const ReviewPillContainer = ({postId}: {postId: string}) => {
  const { data } = useQuery(ReviewPillCommentsQuery, {
    variables: {
      selector: { reviews: { postId: postId, minimumKarma: 5 } },
      limit: 5,
      enableTotal: false,
    },
    fetchPolicy: 'cache-and-network',
    context: lowPriorityContext,
    notifyOnNetworkStatusChange: true,
  });

  const reviews = data?.comments?.results;
  
  if (!reviews?.length) {
    return null;
  }
  
  return <AnalyticsContext pageElementContext="reviewPillContainer">
    <div className="flex flex-wrap gap-2 pt-6 type-body2 text-[1.1rem]">
      {reviews?.map((review) => (
        <LWTooltip key={review._id} title={<ReviewPreview review={review} />} tooltip={false} placement="bottom-start" flip={false} clickable={true}>
          <HashLink key={review._id} to={`#${review._id}`}>
            <div className="relative z-1 flex cursor-pointer gap-[7px] overflow-hidden rounded-sm bg-panel-review-gold px-2.5 pt-[3px] pb-1 whitespace-nowrap text-always-white">
              Review by
              <div className="-ml-[3px]">
                <UsersNameDisplay noTooltip user={review.user} simple />
              </div>
            </div>
          </HashLink>
        </LWTooltip>
      ))}
  </div>
  </AnalyticsContext>
}

export default ReviewPillContainer;
