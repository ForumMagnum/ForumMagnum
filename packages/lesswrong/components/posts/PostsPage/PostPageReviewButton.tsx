import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import { forumTitleSetting } from "@/lib/instanceSettings";
import { canNominate, REVIEW_YEAR, postEligibleForReview } from "@/lib/reviewUtils";
import { useCurrentUser } from "@/components/common/withUser";
import ReviewVotingWidget from "../../review/ReviewVotingWidget";
import ReviewPostButton from "../../review/ReviewPostButton";
import LWTooltip from "../../common/LWTooltip";

function PostPageReviewButton({post}: {post: PostsWithNavigation|PostsWithNavigationAndRevision|PostsList|SunshinePostsList}) {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();

  if (!postEligibleForReview(post)) return null;
  return (
    <div className="flex flex-col items-center justify-center px-4 pt-4 pb-12">
      {canNominate(currentUser, post) && <ReviewVotingWidget post={post}/>}
      <ReviewPostButton post={post} year={REVIEW_YEAR+""} reviewMessage={<LWTooltip title={`Write up your thoughts on what was good about a post, how it could be improved, and how you think stands the tests of time as part of the broader ${forumTitleSetting.get(forumType)} conversation`} placement="bottom">
        <div className="mt-2 inline-block rounded-sm border border-primary-main px-4 py-2">Review</div>
      </LWTooltip>}/>
    </div>
  )
}

export default PostPageReviewButton;
