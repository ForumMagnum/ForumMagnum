import React from 'react';
import classNames from 'classnames';
import type { VoteArrowIconProps } from './VoteArrowIcon';
import { getVoteButtonColor, VOTE_BUTTON_CLASSES, VOTE_BUTTON_INNER_CLASSES, VOTE_BUTTON_ENTERING_CLASSES } from './VoteButton';

const ORIENTATION_CLASSES = {
  up: "VoteArrowIconHollow-up",
  right: "-rotate-270",
  down: "-rotate-180",
  left: "-rotate-90",
};

const UpArrowIcon = ({className}: {className: string}) =>
  <svg
    className={className}
    viewBox="6 6 12 12"
  >
    <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z" />
    <path fill="none" d="M0 0h24v24H0z" />
  </svg>


const VoteArrowIconHollow = ({
  orientation,
  enabled = true,
  color,
  animation,
  alwaysColored,
}: VoteArrowIconProps) => {
  const { state, eventHandlers } = animation;
  const voted = state.mode !== "idle" || state.vote !== "neutral";

  return (
    <button
      className={classNames(VOTE_BUTTON_CLASSES, ORIENTATION_CLASSES[orientation])}
      type="button"
      {...(enabled ? eventHandlers : {})}
    >
      <span className={VOTE_BUTTON_INNER_CLASSES}>
        <UpArrowIcon
          className={classNames(
            "pointer-events-none size-[1em] fill-current text-[50%] opacity-60",
            (voted || alwaysColored) && getVoteButtonColor(color, "main"),
          )}
        />
        {((state.mode==="idle" && state.vote==="big") || (state.mode !== "idle")) &&
          <UpArrowIcon
            className={classNames(
              "pointer-events-none absolute size-[1em] fill-current",
              state.mode === "animating" && VOTE_BUTTON_ENTERING_CLASSES,
              state.mode === "completed" ? "-top-[75%] text-[90%] opacity-100" : "-top-[70%] text-[82%]",
              getVoteButtonColor(color, "light"),
            )}
          />
        }
      </span>
    </button>
  );
};

export default VoteArrowIconHollow;


