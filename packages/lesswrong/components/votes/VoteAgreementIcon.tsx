import React from 'react';
import classNames from 'classnames';
import { BaseVoteArrowIconProps } from './VoteArrowIcon';
import ForumIcon from "../common/ForumIcon";
import { getVoteButtonColor, VOTE_BUTTON_CLASSES, VOTE_BUTTON_INNER_CLASSES, VOTE_BUTTON_ENTERING_CLASSES } from './VoteButton';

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
            bigVoted ? "opacity-0" : "opacity-60",
            (voted || alwaysColored) && getVoteButtonColor(color, "main"),
          )}
        />

        {/* Strong vote icons */}
        {bigVoted && <>
          <ForumIcon
            icon={primaryIcon}
            className={classNames(
              "pointer-events-none absolute opacity-100",
              state.mode === "animating" && VOTE_BUTTON_ENTERING_CLASSES,
              upOrDown === "Downvote" ? "top-0 -left-0.5 text-[80%]" : "-top-[3px] left-0.5 h-[23px] text-[82%]",
              getVoteButtonColor(color, "light"),
            )}
          />
          <ForumIcon
            icon={bigVoteAccentIcon}
            className={classNames(
              "pointer-events-none absolute h-3.5 opacity-60",
              state.mode === "animating" && VOTE_BUTTON_ENTERING_CLASSES,
              upOrDown === "Downvote" ? "transform-[scale(1.4)_translate(-4.1px,2.3px)]" : "-translate-x-[4.5px] -translate-y-0.5 text-[50%]",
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
