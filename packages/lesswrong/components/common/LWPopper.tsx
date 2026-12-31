"use client";
import React, {use, createContext, MutableRefObject, ReactNode, useState, useRef, useLayoutEffect, RefObject} from 'react';
import type { Placement as PopperPlacementType } from "popper.js"
import classNames from 'classnames';
import { usePopper } from 'react-popper';
import { createPortal } from 'react-dom';
import type { Modifier, State } from '@popperjs/core/lib/types';

export const LW_POPPER_TOOLTIP_CLASSES = "relative z-lw-popper-tooltip rounded-sm bg-panel-tooltip-background p-2 type-body2 text-[1rem] text-always-white type-content-numerals";

const matchAnchorWidthModifier: Modifier<"matchAnchorWidth", Record<string, never>> = {
  name: "matchAnchorWidth",
  enabled: true,
  phase: "beforeWrite",
  requires: ["computeStyles"],
  fn: ({state}) => {
    state.styles.popper.width = `${state.rects.reference.width}px`;
  },
};

// This is a wrapper around the Popper library so we can easily replace it with different versions and
// implementations
const LWPopper = ({
  children,
  className,
  tooltip=false,
  allowOverflow,
  overflowPadding,
  preventOverflowOnBothAxes,
  matchAnchorWidth,
  roundOffsets = true,
  flip = !allowOverflow,
  open,
  anchorEl,
  distance=0,
  placement,
  clickable = true,
  hideOnTouchScreens,
  updateRef
}: {
  children: ReactNode,
  tooltip?: boolean,
  allowOverflow?: boolean,
  overflowPadding?: number,
  /** Also shift along the placement axis when there is not enough space beside the anchor. */
  preventOverflowOnBothAxes?: boolean,
  /** Make the popper exactly as wide as its anchor. */
  matchAnchorWidth?: boolean,
  /**
   * Whether the popper's position is rounded to whole device pixels. Turn off
   * for content that has to line up exactly with an anchor that may be at a
   * fractional position.
   */
  roundOffsets?: boolean,
  /**
   * Whether to switch to the opposite side of the anchor when there isn't enough
   * space on the preferred side. Defaults to true unless allowOverflow is set.
   */
  flip?: boolean,
  open: boolean,
  placement?: PopperPlacementType,
  anchorEl: any,
  distance?: number,
  className?: string,
  clickable?: boolean,
  hideOnTouchScreens?: boolean,
  updateRef?: MutableRefObject<(() => Promise<Partial<State>>) | null | undefined>
}) => {
  const [popperElement, setPopperElement] = useState<HTMLElement | null>(null);

  const flipModifier = !flip ? [
    {
      name: 'flip',
      enabled: false,
    }
  ] : [];

  const preventOverflowModifier = [
    {
      name: 'preventOverflow',
      enabled: !allowOverflow,
      options: {padding: overflowPadding, altAxis: preventOverflowOnBothAxes},
    }
  ];

  const { styles: popperStyles, attributes, update } = usePopper(anchorEl, popperElement, {
    placement,
    modifiers: [
      {
        name: 'computeStyles',
        options: {
          // This misnamed option causes the emitted styles to use `transform`
          // rather than `left` and `top`. Under some browsers at some zoom
          // levels, this causes ugly resampling. (This has no effect on whether
          // GPU acceleration is used or on performance.)
          gpuAcceleration: false,
          // Bottom/right offsets drift when the containing block changes size,
          // such as while a settings panel expands. Keep coordinates relative to top/left.
          adaptive: false,
          roundOffsets,
        },
      },
      ...(distance>0 ? [{
        name: "offset",
        options: {
          offset: [0, distance]
        },
      }] : []),
      ...flipModifier,
      ...preventOverflowModifier,
      ...(matchAnchorWidth ? [matchAnchorWidthModifier] : []),
    ],
  });

  const latestUpdateRef = useRef<(() => Promise<Partial<State>>) | null>(null);
  if (update) {
    latestUpdateRef.current = update
    if (updateRef) updateRef.current = update
  }

  // Reposition when async content changes the popper's size.
  useLayoutEffect(() => {
    if (!popperElement) return;
    const observer = new ResizeObserver(() => {
      void latestUpdateRef.current?.();
    });
    observer.observe(popperElement);
    return () => observer.disconnect();
  }, [popperElement]);

  if (!open)
    return null;
  
  // In some cases, interacting with something inside a popper will cause a rerender that detaches the anchorEl
  // This happened in hovers on in-line reacts, and the button to create a new react ended up on the top-left corner of the page
  // NB: popper also supports "virtual elements" (plain objects with a
  // getBoundingClientRect method and no isConnected property), used e.g. by
  // useHover to anchor to a specific wrapped-line segment -- those don't have
  // isConnected, so we guard by checking whether the property exists first.
  if (anchorEl && "isConnected" in anchorEl && !anchorEl.isConnected) {
    return null;
  }
  
  // We use createPortal to place the tooltip element in a container a ways
  // up the tree, to avoid inheriting styles and positioning that we may not
  // want. However, we need to avoid portaling across a React <Activity>,
  // because that will cause components to remain mounted (but with their styles
  // unmounted) after page navigations.
  const tooltipContainer = use(PopperPortalContainerContext)?.current;
  if (!tooltipContainer) return null;
  return <>{
    createPortal(
      <div
        ref={setPopperElement}
        className={classNames(
          tooltip ? LW_POPPER_TOOLTIP_CLASSES : "relative z-lw-popper-tooltip",
          !clickable && "pointer-events-none",
          hideOnTouchScreens && "pointer-coarse:hidden",
          className,
        )}
        style={popperStyles.popper}
        {...attributes.popper}
      >
        { children }
      </div>,
      tooltipContainer
    )
  }</>
};

const PopperPortalContainerContext = createContext<RefObject<HTMLDivElement|null>|null>(null);
export const PopperPortalProvider = ({children}: {
  children: React.ReactNode
}) => {
  const popperContainerRef = useRef<HTMLDivElement|null>(null);
  return <>
    <PopperPortalContainerContext.Provider value={popperContainerRef}>
      {children}
    </PopperPortalContainerContext.Provider>
    <div ref={popperContainerRef}/>
  </>
}

export default LWPopper;
