import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { useVote } from './withVote';
import { useVoteButtonsDisabled } from './useVoteButtonsDisabled';
import { VotingSystem } from '@/lib/voting/votingSystemTypes';
import { TooltipSpan } from '../common/FMTooltip';
import OverallVoteButton from "./OverallVoteButton";
import { Typography } from "../common/Typography";

const TOOLTIP_CLASSES = "ml-0 bg-panel-default! text-[1rem] text-grey-500 transition-opacity duration-150 ease-[cubic-bezier(0.4,0,1,1)]";

const LWPostsPageTopHeaderVote = ({post, votingSystem}: {
  post: PostsWithVotes,
  votingSystem: VotingSystem<PostsWithVotes>,
}) => {
  const { isAF } = useForumType();
  const voteProps = useVote(post, "Posts", votingSystem);

  const {fail, reason: whyYouCantVote} = useVoteButtonsDisabled();
  const canVote = !fail;

  // Can't do top, since in context this always has tags above it
  const tooltipPlacement = 'bottom' as const;

  const tooltipText = <div>
    <div>{`${voteProps.voteCount} ${voteProps.voteCount === 1 ? "vote" : "votes"}`}</div>
    {post.af && !isAF && <div><em>{post.afBaseScore} karma on AlignmentForum</em></div>}
  </div>

  return (
    <div className="flex flex-col items-center justify-end rounded-[4px] opacity-76">
      <TooltipSpan
        title={whyYouCantVote ?? "Click-and-hold for strong vote (click twice on mobile)"}
        placement={tooltipPlacement}
        styling="tooltip"
        distance={16}
        popperClassName={TOOLTIP_CLASSES}
      >
        <div className="mb-0.5 [&_.VoteArrowIconSolid-root]:text-grey-800">
          <OverallVoteButton
            orientation="up"
            color="secondary"
            upOrDown="Upvote"
            enabled={canVote}
            solidArrow
            {...voteProps}
          />
        </div>
      </TooltipSpan>
      <div className={classNames("mx-2", isAF ? "-my-1" : "-my-0.5")}>
        <TooltipSpan
          title={tooltipText}
          placement={tooltipPlacement}
          styling="tooltip"
          distance={16}
          popperClassName={TOOLTIP_CLASSES}
        >
          {/* Have to make sure to wrap this in a div because Tooltip requires
            * a child that takes refs */}
          <div>
            <Typography
              variant="headline"
              className="LWPostsPageTopHeaderVote-voteScore relative z-posts-vote font-sans text-[1rem] text-grey-600 lining-nums"
            >
              {voteProps.baseScore}
            </Typography>
          </div>
        </TooltipSpan>
      </div>
      <TooltipSpan
        title={whyYouCantVote ?? "Click-and-hold for strong vote (click twice on mobile)"}
        placement={tooltipPlacement}
        styling="tooltip"
        distance={16}
        popperClassName={TOOLTIP_CLASSES}
      >
        <div className="[&_.VoteArrowIconSolid-root]:text-grey-800">
          <OverallVoteButton
            orientation="down"
            color="error"
            upOrDown="Downvote"
            enabled={canVote}
            solidArrow
            {...voteProps}
          />
        </div>
      </TooltipSpan>
    </div>
  );
}

export default LWPostsPageTopHeaderVote;


