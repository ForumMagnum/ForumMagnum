import React, { useEffect, useReducer, useRef } from 'react';
import { strongVoteDelay } from './constants';

export type VoteColor = "error"|"primary"|"secondary";

export const VOTE_BUTTON_CLASSES = "relative m-0 inline-flex h-auto w-auto flex-none cursor-pointer touch-manipulation appearance-none items-center justify-center overflow-visible rounded-[50%] border-none bg-transparent p-0 text-center align-middle [font-size:inherit] text-grey-400 no-underline transition-[background-color] duration-150 ease-standard outline-none select-none [-webkit-tap-highlight-color:transparent] [&::-moz-focus-inner]:border-0";
export const VOTE_BUTTON_INNER_CLASSES = "flex w-full [align-items:inherit] [justify-content:inherit]";
export const VOTE_BUTTON_ENTERING_CLASSES = "animate-[1000ms_1_normal_strongVote] transition-opacity duration-1000 ease-[cubic-bezier(0.74,-0.01,1,1)]";

export const getVoteButtonColor = (color: VoteColor, shade: "main"|"light") => {
  if (shade === 'main') {
    switch(color) {
      case "error":     return "text-error-main";
      case "primary":   return "text-primary-main";
      case "secondary": return "text-secondary-main";
    }
  } else {
    switch(color) {
      case "error":     return "text-error-light";
      case "primary":   return "text-primary-light";
      case "secondary": return "text-secondary-light";
    }
  }
}

type VoteStrength = "big"|"small"|"neutral";
type VoteButtonAnimationState =
    { mode: "idle", vote: VoteStrength }
  | { mode: "animating", from: VoteStrength, timer: ReturnType<typeof setTimeout> }
  | { mode: "completed", from: VoteStrength }
export type VoteButtonAnimationHandlers = {
  state: VoteButtonAnimationState
  eventHandlers: {
    onPointerDown: (e: React.PointerEvent) => void,
    onMouseDown: any,
    onMouseUp: any,
    onMouseOut: any,
    onClick: any
  }
}

export const VoteButtonAnimation = ({
  vote, currentStrength,
  children,
}: {
  vote: (strength: "big"|"small"|"neutral") => void,
  currentStrength: "big"|"small"|"neutral",
  solidArrow?: boolean,
  largeArrow?: boolean,
  children: (animationHandlers: VoteButtonAnimationHandlers) => React.ReactNode
}) => {
  const [_renderCount, forceRerender] = useReducer(c => c+1, 0);
  const animationState = useRef<VoteButtonAnimationState>({
    mode: "idle",
    vote: currentStrength
  });
  
  const lastPointerType = useRef<string|null>(null);
  // Decide by the input device rather than by isMobile(), because iPad Safari
  // sends a desktop user agent and then only fires mouse events after the
  // finger lifts, which made press-and-hold strong votes impossible.
  const isTapInput = () => lastPointerType.current !== "mouse";

  const handlePointerDown = (e: React.PointerEvent) => {
    lastPointerType.current = e.pointerType;
  }

  useEffect(() => {
    if (animationState.current.mode === "idle" && animationState.current.vote !== currentStrength) {
      animationState.current = {
        mode: "idle",
        vote: currentStrength,
      };
      forceRerender();
    }
  }, [currentStrength]);

  const handleMouseDown = () => {
    if(!isTapInput()) {
      if (animationState.current.mode === "idle") {
        if (animationState.current.vote === "big") {
          vote("small");
          animationState.current = {
            mode: "idle",
            vote: "small",
          };
        } else {
          const initialVote = animationState.current.vote;
          animationState.current = {
            mode: "animating",
            from: initialVote,
            timer: setTimeout(() => {
              if (animationState.current.mode === "animating") {
                clearTimeout(animationState.current.timer);
              }
              animationState.current = {
                mode: "completed",
                from: initialVote,
              };
              forceRerender();
            }, strongVoteDelay),
          };
        }
      }
      forceRerender();
    }
  }

  const clearState = () => {
    if (animationState.current.mode === "animating") {
      clearTimeout(animationState.current.timer);
      animationState.current = { mode: "idle", vote: animationState.current.from };
      forceRerender();
    }
  }

  const handleMouseUp = () => {
    if(!isTapInput()) {
      if (animationState.current.mode === "completed") {
        vote("big");
        animationState.current = {
          mode: "idle",
          vote: "big",
        };
      } else if (animationState.current.mode === "animating") {
        clearTimeout(animationState.current.timer);
        if (animationState.current.from === "neutral") {
          vote("small");
          animationState.current = {
            mode: "idle",
            vote: "small",
          };
        } else if (animationState.current.from === "small") {
          vote("neutral");
          animationState.current = {
            mode: "idle",
            vote: "neutral",
          };
        }
      }
      forceRerender();
    }
  }
  
  const handleClick = () => {
    if(isTapInput()) {
      // This causes the following behavior (repeating after 3rd click):
      // 1st Click: small upvote; 2nd Click: big upvote; 3rd Click: cancel big upvote (i.e. going back to no vote)
      if (currentStrength === "small") {
        vote("big")
        animationState.current = {
          mode: "idle",
          vote: "big",
        };
      } else if (currentStrength === "neutral") {
        vote("small")
        animationState.current = {
          mode: "idle",
          vote: "small",
        };
      } else {
        vote("neutral")
        animationState.current = {
          mode: "idle",
          vote: "neutral",
        };
      }
      clearState()
    }
  }
  
  const handleMouseOut = () => {
    handleMouseUp();
  }

  return children({
    eventHandlers: {
      onPointerDown: handlePointerDown,
      onMouseDown: handleMouseDown,
      onMouseUp: handleMouseUp,
      onClick: handleClick,
      onMouseOut: handleMouseOut
    },
    state: animationState.current,
  });
}
