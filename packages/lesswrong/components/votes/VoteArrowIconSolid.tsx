import React from 'react';
import classNames from 'classnames';
import { SoftUpArrowIcon } from '../icons/softUpArrowIcon';
import { SoftUpArrowIconCap } from '../icons/softUpArrowIconCap';
import type { BaseVoteArrowIconProps } from './VoteArrowIcon';
import { getVoteButtonColor, VOTE_BUTTON_CLASSES, VOTE_BUTTON_INNER_CLASSES, VOTE_BUTTON_ENTERING_CLASSES } from './VoteButton';
import { largeVoteArrowSize } from './constants';

const ORIENTATION_CLASSES = {
  up: "",
  right: "-rotate-270",
  down: "top-px -rotate-180",
  left: "-rotate-90",
};

const VoteArrowIconSolid = ({
  orientation,
  enabled = true,
  color,
  animation,
  alwaysColored,
  largeArrow = false,
}: BaseVoteArrowIconProps) => {
  const { state, eventHandlers } = animation;

  const iconSize = largeArrow ? largeVoteArrowSize : 10;
  const voted = state.mode !== "idle" || state.vote !== "neutral";

  return (
    <button
      className={classNames(
        VOTE_BUTTON_CLASSES,
        ORIENTATION_CLASSES[orientation],
        "VoteArrowIconSolid-root relative",
        largeArrow && ORIENTATION_CLASSES[orientation],
      )}
      type="button"
      {...(enabled ? eventHandlers : {})}
    >
    <span className={VOTE_BUTTON_INNER_CLASSES}>
      <SoftUpArrowIcon
        width={iconSize}
        height={iconSize}
        className={classNames(
          "pointer-events-none opacity-60",
          (voted || alwaysColored) && getVoteButtonColor(color, "main"),
        )}
      />
      
      {((state.mode==="idle" && state.vote==="big") || (state.mode !== "idle")) && <SoftUpArrowIconCap
        className={classNames(
          "pointer-events-none absolute",
          state.mode === "animating" && VOTE_BUTTON_ENTERING_CLASSES,
          largeArrow ? "size-3.5 scale-160" : "-top-[35%] size-2.5 scale-140",
          largeArrow && state.mode !== "completed" && "-top-[30%] text-[100%]",
          !largeArrow && state.mode !== "completed" && "text-[82%]",
          state.mode === "completed" && (largeArrow ? "text-[110%]" : "text-[90%]"),
          getVoteButtonColor(color, "light"),
          state.mode === "completed" && "-top-[35%]",
        )}
      />}
    </span>
    </button>
  );
};

export default VoteArrowIconSolid;
