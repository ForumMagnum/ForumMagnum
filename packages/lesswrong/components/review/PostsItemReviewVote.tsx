import { useForumType } from '@/components/hooks/useForumType';
import React, { useState } from 'react';
import { Card } from "@/components/widgets/Paper";
import { useCurrentUser } from '../common/withUser';
import { forumTitleSetting } from '../../lib/instanceSettings';
import { canNominate, getCostData, getReviewPhase, REVIEW_YEAR, VoteIndex } from '../../lib/reviewUtils';
import classNames from 'classnames';
import ReviewVotingWidget from "./ReviewVotingWidget";
import LWPopper from "../common/LWPopper";
import LWTooltip from "../common/LWTooltip";
import ReviewPostButton from "./ReviewPostButton";
import { useCurrentUserReviewVote } from '../hooks/useCurrentUserReviewVote';
import Loading from '../vulcan-core/Loading';

const VOTE_CLASSES: Record<number, string> = {
  1: "bg-error-dark text-inverted-background-text",
  2: "bg-error-light text-inverted-background-text",
  3: "bg-grey-300",
  4: "text-grey-600",
  5: "bg-grey-300",
  6: "bg-grey-500 text-inverted-background-text",
  7: "bg-grey-700 text-inverted-background-text",
};

const PostsItemReviewVote = ({post, marginRight=true}: {
  post: PostsListBase,
  marginRight?: boolean
}) => {
  const { forumType } = useForumType();
  const [anchorEl, setAnchorEl] = useState<any>(null)

  const currentUser = useCurrentUser()

  const skip = !canNominate(currentUser, post);
  const { vote: currentUserReviewVote, loading } = useCurrentUserReviewVote(post._id, skip);

  if (skip) return null
  if (loading) return <Loading />

  const voteIndex = currentUserReviewVote?.qualitativeScore || 0
  const displayVote = getCostData({})[voteIndex as VoteIndex]?.value
  const nominationsPhase = getReviewPhase() === "NOMINATIONS"

  return <div onMouseLeave={() => setAnchorEl(null)}>

    <LWTooltip title={`${nominationsPhase ? "Nominate this post by casting a nomination vote" : "Update your vote"}`} placement="right">
      <div className={classNames(
        "w-10 cursor-pointer text-center type-small-text type-content-numerals",
        marginRight && "ml-2.5",
      )} onClick={(e) => setAnchorEl(e.target)}>
        {(voteIndex !== 0)
          ? (
            <span className={classNames(
              VOTE_CLASSES[voteIndex],
              "inline-block w-6 rounded-sm border border-grey-alpha/20 py-0.5",
            )}>
              {displayVote}
            </span>
          )
          : <span className="inline-block w-10 rounded-sm border border-grey-alpha/20 py-0.5">Vote</span>
        }
      </div>
    </LWTooltip>

    <LWPopper placement="right" anchorEl={anchorEl} open={!!anchorEl}>
      <Card className="p-2 text-center">
        <ReviewVotingWidget post={post} />
        <ReviewPostButton post={post} year={REVIEW_YEAR+""} reviewMessage={<LWTooltip title={`Write up your thoughts on what was good about a post, how it could be improved, and how you think stands the tests of time as part of the broader ${forumTitleSetting.get(forumType)} conversation`} placement="bottom">
        <div className="py-1 type-body2 text-primary-main">Write a Review</div>
      </LWTooltip>}/>
      </Card>
    </LWPopper>
  </div>
}

export default PostsItemReviewVote


