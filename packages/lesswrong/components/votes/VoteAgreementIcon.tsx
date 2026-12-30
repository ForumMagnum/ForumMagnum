import React from 'react';
import classNames from 'classnames';
import { BaseVoteArrowIconProps } from './VoteArrowIcon';
import ForumIcon from "../common/ForumIcon";
import { getVoteButtonColor, VOTE_BUTTON_CLASSES, VOTE_BUTTON_INNER_CLASSES, VOTE_BUTTON_ENTERING_CLASSES } from './VoteButton';

const SMALL_ARROW_BIG_VOTED_CLASSES = "pointer-events-none absolute h-3.5 transform-[scale(1.4)_translate(-4.1px,2.3px)]";

const VoteAgreementIcon = ({
  orientation,
  enabled = true,
  color,
  animation,
  alwaysColored,
}: BaseVoteArrowIconProps) => {
  const { state, eventHandlers } = animation;
  const upOrDown = orientation === "left" ? "Downvote" : "Upvote"
  
  const primaryIcon =  (upOrDown === "Downvote") ? "CrossReaction" : "TickReaction"
  const bigVoteAccentIcon = (upOrDown === "Downvote") ? "CrossReactionCap" : "TickReaction"

  const bigVoteVisible = (state.mode==="idle" && state.vote==="big") || (state.mode !== "idle");

  const voted = state.mode !== "idle" || state.vote !== "neutral";
  const bigVoted = state.mode !== "idle" || state.vote === "big";

  return (
    <button
      className={classNames(VOTE_BUTTON_CLASSES, "bottom-0.5")}
      type="button"
      {...(enabled ? eventHandlers : {})}
    >
    <span className={VOTE_BUTTON_INNER_CLASSES}>
      <div className="relative size-[18px]">
        <ForumIcon
          icon={primaryIcon}
          className={classNames(
            "absolute",
            upOrDown === "Downvote" ? "top-1.5 left-1 text-[45%]" : "top-[3px] left-0.5 h-[15px] text-[50%]",
            upOrDown === "Downvote" && !bigVoteVisible && "opacity-60",
            upOrDown !== "Downvote" && !bigVoteVisible && "opacity-60",
            bigVoteVisible && "opacity-0",
            (voted || alwaysColored) && getVoteButtonColor(color, "main"),
          )}
        />

        {/* Strong vote icons */}
        {((state.mode==="idle" && state.vote==="big") || (state.mode !== "idle")) && <>
          <ForumIcon
            icon={primaryIcon}
            className={classNames(
              "pointer-events-none absolute",
              state.mode === "animating" && VOTE_BUTTON_ENTERING_CLASSES,
              upOrDown === "Downvote" && !bigVoteVisible && "top-px left-[5px] text-[70%] opacity-0",
              upOrDown !== "Downvote" && "-top-[3px] left-0.5 h-[23px] text-[82%]",
              upOrDown !== "Downvote" && !bigVoteVisible && "opacity-0",
              bigVoteVisible && upOrDown === "Downvote" && "top-0 -left-0.5 text-[80%]",
              getVoteButtonColor(color, "light"),
              bigVoteVisible && "opacity-100",
            )}
          />
          <ForumIcon
            icon={bigVoteAccentIcon}
            className={classNames(
              state.mode === "animating" && VOTE_BUTTON_ENTERING_CLASSES,
              upOrDown === "Downvote" ? SMALL_ARROW_BIG_VOTED_CLASSES : "pointer-events-none absolute h-3.5 -translate-x-[4.5px] -translate-y-0.5 text-[50%]",
              upOrDown === "Downvote" && bigVoted && "opacity-60",
              upOrDown !== "Downvote" && bigVoted && "opacity-60",
              bigVoteVisible && upOrDown === "Downvote" ? SMALL_ARROW_BIG_VOTED_CLASSES : "pointer-events-none absolute h-3.5 text-[50%]",
              bigVoteVisible && upOrDown === "Downvote" && bigVoted && "opacity-60",
              !(bigVoteVisible && upOrDown === "Downvote") && bigVoted && "opacity-60",
              !bigVoted && "opacity-0",
              getVoteButtonColor(color, "light"),
            )}
          />
        </>}
      </div>
    </span>
    </button>
  )
}

export default VoteAgreementIcon;
