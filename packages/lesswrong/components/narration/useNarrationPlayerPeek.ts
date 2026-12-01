import { useCallback, useEffect, useMemo, useRef, useState, type FocusEvent } from "react";
import { useIsAboveBreakpoint } from "@/components/hooks/useScreenWidth";
import { NARRATION_PLAYER_FLOATING_BREAKPOINT } from "./narrationPlayerLayout";

/** How long the pointer has to stay on the button before the player appears */
const OPEN_DELAY_MS = 150;
/**
 * How long the player stays after the pointer has left it and its button.
 * There's a gap between the two, which this is long enough to cross.
 */
const CLOSE_DELAY_MS = 300;

export interface NarrationPlayerPeekButtonHandlers {
  onMouseEnter: () => void
  onMouseLeave: () => void
}

export interface NarrationPlayerPeekPlayerHandlers extends NarrationPlayerPeekButtonHandlers {
  onFocus: () => void
  onBlur: (event: FocusEvent<HTMLElement>) => void
}

export interface NarrationPlayerPeek {
  /** Whether to show the player although it hasn't been pinned open */
  isPeeking: boolean
  /** For the button that opens the player. Null where the player doesn't float, and so isn't shown by hovering. */
  buttonHandlers: NarrationPlayerPeekButtonHandlers|null
  /** For the player's outermost element */
  playerHandlers: NarrationPlayerPeekPlayerHandlers
  /** Stops showing the player, wherever the pointer is: it has to leave and come back to show it again */
  stopPeeking: () => void
}

/**
 * The floating narration player shows while the pointer is over the button
 * that opens it, and stays for as long as the pointer is over either of them,
 * or the keyboard's focus is inside the player. That last is so that it's
 * still there after a <select> inside it has been used: the menu that opens
 * isn't part of the player, and the pointer can end up outside it.
 */
export function useNarrationPlayerPeek(): NarrationPlayerPeek {
  const [isPeeking, setIsPeeking] = useState(false);
  const isFloating = useIsAboveBreakpoint(NARRATION_PLAYER_FLOATING_BREAKPOINT);
  const pointerIsOverRef = useRef(false);
  const focusIsWithinRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout|null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  useEffect(() => clearTimer, [clearTimer]);

  const closeUnlessInUseAfterDelay = useCallback(() => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      if (!pointerIsOverRef.current && !focusIsWithinRef.current) {
        setIsPeeking(false);
      }
    }, CLOSE_DELAY_MS);
  }, [clearTimer]);

  const onPointerLeave = useCallback(() => {
    pointerIsOverRef.current = false;
    closeUnlessInUseAfterDelay();
  }, [closeUnlessInUseAfterDelay]);

  const buttonHandlers = useMemo(() => ({
    onMouseEnter: () => {
      pointerIsOverRef.current = true;
      clearTimer();
      timerRef.current = setTimeout(() => setIsPeeking(true), OPEN_DELAY_MS);
    },
    onMouseLeave: onPointerLeave,
  }), [clearTimer, onPointerLeave]);

  const playerHandlers = useMemo(() => ({
    onMouseEnter: () => {
      pointerIsOverRef.current = true;
      clearTimer();
    },
    onMouseLeave: onPointerLeave,
    onFocus: () => {
      focusIsWithinRef.current = true;
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        focusIsWithinRef.current = false;
        closeUnlessInUseAfterDelay();
      }
    },
  }), [clearTimer, onPointerLeave, closeUnlessInUseAfterDelay]);

  const stopPeeking = useCallback(() => {
    clearTimer();
    pointerIsOverRef.current = false;
    focusIsWithinRef.current = false;
    setIsPeeking(false);
  }, [clearTimer]);

  return { isPeeking, buttonHandlers: isFloating ? buttonHandlers : null, playerHandlers, stopPeeking };
}
