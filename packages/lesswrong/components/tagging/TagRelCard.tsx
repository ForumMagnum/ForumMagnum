import React from 'react';
import { useVoteButtonsDisabled } from '../votes/useVoteButtonsDisabled';
import { useVote } from '../votes/withVote';
import TagPreview from "./TagPreview";
import OverallVoteButton from "../votes/OverallVoteButton";
import TagRelevanceButton from "./TagRelevanceButton";
import LWTooltip from "../common/LWTooltip";

const TagRelCard = ({tagRel}: {
  tagRel: TagRelMinimumFragment,
}) => {
  const voteProps = useVote(tagRel, "TagRels");
  const newlyVoted = !!(tagRel.currentUserVote==="smallUpvote" && voteProps.voteCount === 1)

  // We check both whether the current user can vote at all, and whether they can specifically vote on this tagrel
  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  const canVote = tagRel.currentUserCanVote && !fail;
  
  const TooltipIfDisabled = (canVote
    ? ({children}: {children: React.ReactNode}) => <>{children}</>
    : ({children}: {children: React.ReactNode}) => <LWTooltip
      placement="top"
      title={whyYouCantVote}
    >
      {children}
    </LWTooltip>
  )
  return <div>
    <div className="mt-0.5 ml-4 type-content-numerals">
      <LWTooltip title="How relevant is this tag to this post?" placement="top">
        <span className="mr-2 text-grey-600">
          Relevance
        </span>
      </LWTooltip>
      <TooltipIfDisabled>
        <div className="inline-block text-[25px]">
          <OverallVoteButton
            orientation="left"
            color="error"
            upOrDown="Downvote"
            enabled={canVote}
            {...voteProps}
          />
        </div>
      </TooltipIfDisabled>
      <span className="mx-1 text-grey-1000">
        {voteProps.baseScore}
      </span>
      <TooltipIfDisabled>
        <div className="inline-block text-[25px]">
          <OverallVoteButton
            orientation="right"
            color="secondary"
            upOrDown="Upvote"
            enabled={canVote}
            {...voteProps}
          />
        </div>
      </TooltipIfDisabled>
      {newlyVoted && <span className="absolute top-[7px] right-0">
        <LWTooltip
          title={`Remove your relevance vote from this wikitag`}
          placement="top"
        >
          <TagRelevanceButton
            label={`Remove Wikitag`}
            {...voteProps}
            voteType="smallUpvote"
            cancelVote
          />
        </LWTooltip>
      </span>}
      {voteProps.baseScore <= 0 && <span className="absolute top-[7px] right-4 text-grey-400">Removed (refresh page)</span>}
    </div>
    {tagRel.tag && <TagPreview tag={tagRel.tag} autoApplied={tagRel.autoApplied}/>}
  </div>
}

export default TagRelCard


