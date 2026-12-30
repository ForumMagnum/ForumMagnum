import React, { useEffect, useState } from 'react';
import classNames from 'classnames';
import { DEFAULT_QUALITATIVE_VOTE } from "@/lib/collections/posts/helpers";
import { AnalyticsContext } from '../../lib/analyticsEvents';
import { useCurrentUser } from '../common/withUser';
import { eligibleToNominate, getCostData, reviewIsActive } from '../../lib/reviewUtils';
import { SyntheticQualitativeVote } from './ReviewVotingPage';
import LWTooltip from "../common/LWTooltip";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const VOTE_CLASSES: Record<number, string> = {
  1: safeForDarkMode("text-[rgba(125,70,70,0.87)]"),
  2: safeForDarkMode("text-[rgba(125,70,70,0.87)]"),
  3: safeForDarkMode("text-[rgba(125,70,70,0.87)]"),
  4: "text-grey-700",
  5: safeForDarkMode("text-[rgba(70,125,70,0.87)]"),
  6: safeForDarkMode("text-[rgba(70,125,70,0.87)]"),
  7: safeForDarkMode("text-[rgba(70,125,70,0.87)]"),
};

const ReviewVotingButtons = ({post, dispatch, currentUserVote, costTotal}: {post: PostsMinimumInfo, dispatch: any, currentUserVote: SyntheticQualitativeVote|null, costTotal?: number}) => {
  const currentUser = useCurrentUser()

  const [selection, setSelection] = useState(currentUserVote?.score || DEFAULT_QUALITATIVE_VOTE)
  const [isDefaultVote, setIsDefaultVote] = useState(!currentUserVote?.score)

  const createClickHandler = (index: number) => {
    return (e: React.MouseEvent) => {
      // We don't want to change the currently focused post when clicking
      // on the vote buttons, so we stop the event here
      e.preventDefault()
      e.stopPropagation()
      setSelection(index)
      setIsDefaultVote(false)
      dispatch({_id: currentUserVote?._id, postId: post._id, score: index})
    }
  }

  useEffect(() => {
    if (currentUserVote?.score) {
      setSelection(currentUserVote.score)
      setIsDefaultVote(false)
    }
  }, [currentUserVote?.score])

  if (!reviewIsActive()) return <div className="whitespace-pre">Voting period is over.</div>

  if (currentUser?._id === post.userId) return <div className="whitespace-pre">You can't vote on your own posts</div>

  if (!eligibleToNominate(currentUser)) return <div className="whitespace-pre">You aren't eligible to vote</div>

  return <AnalyticsContext pageElementContext="reviewVotingButtons">
    <div className="whitespace-pre">
        {([1,2,3,4,5,6,7] as const).map((i) => {
          return <LWTooltip title={getCostData({costTotal})[i].tooltip} 
          key={`${getCostData({costTotal})[i]}-${i}`}>
            <span
                className={classNames(
                  "mr-0.5 inline-block w-[26px] cursor-pointer rounded-sm border border-grey-alpha/10 py-[3px] text-center type-small-text hover:bg-grey-alpha/7.5",
                  selection !== i && "bg-panel-default",
                  selection === i && isDefaultVote && "bg-grey-alpha/7.5",
                  (selection === i && !isDefaultVote) ? "bg-grey-alpha/50 text-inverted-background-text" : VOTE_CLASSES[i],
                )}
                onClick={createClickHandler(i)}
              >
              {getCostData({costTotal})[i].value}
            </span>
          </LWTooltip>
        })}
    </div>
  </AnalyticsContext>
}

export default ReviewVotingButtons;


