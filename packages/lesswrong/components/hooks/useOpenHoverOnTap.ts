import type React from 'react';
import { useEffect, useEffectEvent, useRef } from 'react';
import type { UseHoverEventHandlers } from '../common/withHover';

/**
 * Makes a `useHover` hover usable on touch screens. Returns event handlers to
 * use in place of the ones from `useHover`.
 *
 * Touch browsers don't send reliable mouse events for hovering: iOS Safari only
 * sends them if the tapped element has a click handler, and mouseleave may
 * arrive immediately after a tap or never. So a hover that was opened by touch
 * ignores mouseleave, and stays open until there's a press outside of it.
 */
export function useOpenHoverOnTap({ enabled = true, hover, eventHandlers, forceUnHover }: {
  enabled?: boolean,
  hover: boolean,
  eventHandlers: UseHoverEventHandlers,
  forceUnHover: () => void,
}) {
  // React bubbles events from portals to their React parents, so this also
  // recognizes presses inside a popper belonging to the hovered element.
  const lastPointerDownInside = useRef<PointerEvent | null>(null);

  const closeIfPressedOutside = useEffectEvent((ev: PointerEvent) => {
    if (ev !== lastPointerDownInside.current) {
      lastPointerDownInside.current = null;
      forceUnHover();
    }
  });

  const listening = enabled && hover;
  useEffect(() => {
    if (!listening) return;
    const onPointerDown = (ev: PointerEvent) => closeIfPressedOutside(ev);
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [listening]);

  if (!enabled) return eventHandlers;

  return {
    onMouseOver: eventHandlers.onMouseOver,
    onMouseLeave: (ev: React.MouseEvent) => {
      const openedByTouch = lastPointerDownInside.current?.pointerType === 'touch';
      if (!openedByTouch) eventHandlers.onMouseLeave(ev);
    },
    onClick: (ev: React.MouseEvent) => {
      if (!hover) eventHandlers.onMouseOver(ev);
    },
    onPointerDown: (ev: React.PointerEvent) => {
      lastPointerDownInside.current = ev.nativeEvent;
    },
  };
}
