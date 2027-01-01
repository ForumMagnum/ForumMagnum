import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import orderBy from 'lodash/orderBy';
import partition from 'lodash/partition';
import { createContext as createSelectableContext, useContext as useSelectableContext } from 'use-context-selector';
import { createPortal } from 'react-dom';
import { getOffsetChainTop } from '@/lib/utils/domUtil';
import { defineStyles, useStyles } from '../hooks/useStyles';

export type SideItemOptions = {
  format: "block"|"icon",
  offsetTop: number,
  measuredElement?: React.RefObject<HTMLElement|null>,
}
const defaultSideItemOptions: SideItemOptions = {
  format: "block",
  offsetTop: 0,
};

type SideItem = {
  id: number
  anchorEl: HTMLElement
  container: HTMLElement
  options: SideItemOptions
  
  anchorTop: number|null
  anchorLeft: number|null
  sideItemHeight: number|null
}
type SideItemsState = {
  maxId: number
  sideItems: SideItem[]
  focusedAnchor: HTMLElement | null
}
type SideItemsPlacementContextType = {
  addSideItem: (anchorEl: HTMLElement, options: SideItemOptions) => HTMLDivElement
  removeSideItem: (anchorEl: HTMLElement) => void
  resizeItem: (anchorEl: HTMLElement, newHeight: number) => void
  setFocusedAnchor: (anchorEl: HTMLElement | null) => void
  remeasure: () => void
}
type SideItemsDisplayContextType = {
  sideItems: SideItem[]
  focusedAnchor: HTMLElement | null
};
const SideItemsPlacementContext = createContext<SideItemsPlacementContextType|null>(null);
/**
 * The provider of this is around the whole page, and its value changes when
 * the page's contents change height. That can be on every frame of an
 * animation, so this isn't a normal context, because when the value of one of
 * those changes, React searches everything inside for components that use it.
 */
const SideItemsDisplayContext = createSelectableContext<SideItemsDisplayContextType|null>(null);

export type SideItemContentContextType = {
};
export const SideItemContentContext = createContext<SideItemContentContextType|null>(null);

export const styles = defineStyles("SideItems", (theme: ThemeType) => ({
  sideItem: {
    position: "absolute",
    width: "100%",
    transition: "top 0.25s ease-in-out",
    pointerEvents: "auto",
  },
  sidebar: {
    position: "relative",
    height: "100%",
    // The sidebar is mostly empty space, and at some widths it overlaps
    // things positioned outside the central column (eg the post-page audio
    // player). Let clicks pass through, except on the side items themselves.
    pointerEvents: "none",
  },
}));

///////////////////////////////////////////////////////////////////////////

function useForceRerender() {
  const [renderCount, rerender] = useReducer(c=>c+1, 0);
  return {renderCount, rerender};
}

export const SideItemsContainer = ({
  children,
  hideBlockSideItems = false,
}: {
  children: React.ReactNode
  hideBlockSideItems?: boolean
}) => {
  const classes = useStyles(styles);
  const state = useRef<SideItemsState>({sideItems: [], maxId: -1, focusedAnchor: null});
  const contentsRef = useRef<HTMLDivElement|null>(null);
  const {renderCount, rerender} = useForceRerender();
  
  const addSideItem = useCallback((anchorEl: HTMLElement, options: SideItemOptions) => {
    const container = document.createElement("div");
    container.setAttribute("class", classes.sideItem);
    state.current.sideItems = [...state.current.sideItems, {
      id: ++state.current.maxId,
      anchorEl, container,
      options,
      anchorTop: null, anchorLeft: null, sideItemHeight: null,
    }];
    rerender();
    return container;
  }, [rerender, classes]);
  
  const removeSideItem = useCallback((anchorEl: HTMLElement) => {
    const removedItemIndex = state.current.sideItems.findIndex(s => s.anchorEl === anchorEl);
    if (removedItemIndex >= 0) {
      const [removedItem] = state.current.sideItems.splice(removedItemIndex, 1);
      if (removedItem) {
        removedItem.container.remove();
      }
      rerender();
    }
  }, [rerender]);
  
  const resizeItem = useCallback((anchorEl: HTMLElement, newHeight: number) => {
    // Find the corresponding sideItem
    const sideItem = state.current.sideItems.find(s => s.container === anchorEl);
    
    // Compare height reported by the ResizeObserver to the last known height.
    // Round down, becauses the ResizeObserver may report a non-integer size,
    // but when we measure it with `Element.clientHeight`, it gets rounded.
    if (sideItem && sideItem.sideItemHeight && Math.abs(sideItem.sideItemHeight - newHeight) >= 1.0) {
      state.current.sideItems = [...state.current.sideItems];
      rerender();
    }
  }, [rerender]);
  
  const setFocusedAnchor = useCallback((anchorEl: HTMLElement | null) => {
    if (state.current.focusedAnchor !== anchorEl) {
      state.current.focusedAnchor = anchorEl;
      rerender();
    }
  }, [rerender]);

  const remeasure = useCallback(() => {
    if (state.current.sideItems.length > 0) {
      rerender();
    }
  }, [rerender]);

  const sideItemsPlacementContext: SideItemsPlacementContextType = useMemo(() => ({
    addSideItem, removeSideItem, resizeItem, setFocusedAnchor, remeasure
  }), [addSideItem, removeSideItem, resizeItem, setFocusedAnchor, remeasure]);
  
  const sideItemsDisplayContext: SideItemsDisplayContextType = useMemo(() => ({
    sideItems: hideBlockSideItems
      ? state.current.sideItems.filter((sideItem) => sideItem.options.format !== "block")
      : state.current.sideItems,
    focusedAnchor: state.current.focusedAnchor,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [renderCount, state.current.sideItems, state.current.focusedAnchor, hideBlockSideItems]);
  
  useEffect(() => {
    // Watch contents for size-change of the central column, which will happen
    // if text reflows because browser width changed, or if the user
    // opened/closed a collapsible section, or various other things. When that
    // happens, rerender, so that the vertical positions of anchor elements are
    // rechecked.
    const contentsDiv = contentsRef.current;
    if (contentsDiv) {
      const resizeObserver = new ResizeObserver(remeasure);
      resizeObserver.observe(contentsDiv);
      
      return () => {
        resizeObserver.disconnect();
      };
    }
  }, [remeasure]);
  
  return (
    <SideItemsPlacementContext.Provider value={sideItemsPlacementContext}>
    <SideItemsDisplayContext.Provider value={sideItemsDisplayContext}>
      <div ref={contentsRef}>
        {children}
      </div>
    </SideItemsDisplayContext.Provider>
    </SideItemsPlacementContext.Provider>
  );
}

/**
 * Whether an element is inside something that the browser is skipping because
 * of `content-visibility: auto`. Those are never near the visible part of the
 * page, and measuring anything inside one makes the browser do layout for it.
 */
function isRenderingSkipped(element: HTMLElement): boolean {
  return !!element.checkVisibility?.() && !element.checkVisibility({ contentVisibilityAuto: true });
}

/** Place side-items next to their anchors, moved down as necessary to not overlap */
function positionSideItems(sidebarColumn: HTMLElement, { sideItems: allSideItems, focusedAnchor }: SideItemsDisplayContextType) {
  const [skippedSideItems, sideItems] = partition(allSideItems, s => isRenderingSkipped(s.anchorEl));
  const sidebarColumnTop = getOffsetChainTop(sidebarColumn);

  // Measure side-item anchor positions and element heights
  // (Note that it's important to do the measurement all at once, and not
  // alternate between measuring and editing the DOM, for performance
  // reasons, as each edit invalidates layout and each measurement triggers
  // reflow if layout is invalidated.)
  for (let i=0; i<sideItems.length; i++) {
    const sideItem = sideItems[i];
    let anchorEl = sideItem.anchorEl;

    // If the anchor is inside hidden content (e.g. a collapsed section with
    // display:none), offsetParent is null and getOffsetChainTop returns 0,
    // which would place the side comment at the top of the page. Walk up to
    // find the nearest visible ancestor so the comment appears next to the
    // collapsed section instead.
    if (anchorEl.offsetParent === null && anchorEl !== document.body && anchorEl.isConnected) {
      let ancestor = anchorEl.parentElement;
      while (ancestor && ancestor.offsetParent === null && ancestor !== document.body) {
        ancestor = ancestor.parentElement;
      }
      if (ancestor) {
        anchorEl = ancestor;
      }
    }

    sideItem.anchorTop = getOffsetChainTop(anchorEl) - sidebarColumnTop + sideItem.options.offsetTop;
    sideItem.anchorLeft = anchorEl.offsetLeft;
    sideItem.sideItemHeight = sideItem.options.measuredElement?.current?.clientHeight ?? sideItem.container.clientHeight;
  }

  // Sort side-items by their anchor position
  const sortedSideItems = orderBy(sideItems,
    [s => s.anchorTop, s => s.anchorLeft]
  );

  const sidebarColumnHeight = sidebarColumn.clientHeight;

  // Compute default positions (single downward pass)
  const positions = new Array<number>(sortedSideItems.length);
  {
    let top = 0;
    for (let i = 0; i < sortedSideItems.length; i++) {
      positions[i] = Math.max(top, sortedSideItems[i].anchorTop!);
      top = positions[i] + sortedSideItems[i].sideItemHeight!;
    }
  }

  // If there's a focused item, adjust positions so the focused item sits
  // at its anchor, then cascade any overlaps.
  const focusedIndex = focusedAnchor
    ? sortedSideItems.findIndex(s => s.anchorEl === focusedAnchor)
    : -1;

  if (focusedIndex >= 0) {
    // Place focused item at its anchor position
    positions[focusedIndex] = sortedSideItems[focusedIndex].anchorTop!;

    // Items below: recalculate downward from the focused item, which may
    // have moved up and freed space for items below to settle closer to
    // their anchors.
    let bottom = positions[focusedIndex] + sortedSideItems[focusedIndex].sideItemHeight!;
    for (let i = focusedIndex + 1; i < sortedSideItems.length; i++) {
      positions[i] = Math.max(bottom, sortedSideItems[i].anchorTop!);
      bottom = positions[i] + sortedSideItems[i].sideItemHeight!;
    }

    // Items above: only push up if they actually overlap with the item
    // below them. Otherwise keep them at their default positions.
    let top = positions[focusedIndex];
    for (let i = focusedIndex - 1; i >= 0; i--) {
      if (positions[i] + sortedSideItems[i].sideItemHeight! > top) {
        positions[i] = top - sortedSideItems[i].sideItemHeight!;
      }
      top = positions[i];
    }
  }

  // Apply positions
  for (let i = 0; i < sortedSideItems.length; i++) {
    const newTop = positions[i];
    const style = `top:${newTop}px; --sidebar-column-remaining-height: ${sidebarColumnHeight - newTop}px`;
    const container = sortedSideItems[i].container;
    if (container.getAttribute("style") !== style) {
      container.setAttribute("style", style);
    }
  }

  for (const { container } of skippedSideItems) {
    container.style.visibility = "hidden";
  }
}

export const SideItemsSidebar = () => {
  const classes = useStyles(styles);
  const placementContext = useContext(SideItemsPlacementContext);
  const displayContext = useSelectableContext(SideItemsDisplayContext);
  const sideItemColumnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sideItemColumnRef.current) return;
    if (!displayContext) return;
    
    // Place all the side-items in the container, without yet handling their
    // positioning. This makes it possible to measure their heights (which may
    // depend on the width of the column).
    for (const sideItem of displayContext.sideItems) {
      if (sideItem.container.parentNode === sideItemColumnRef.current) {
        continue;
      }
      if (sideItem.container.parentNode !== null) {
        sideItem.container.remove();
      }
      sideItemColumnRef.current.appendChild(sideItem.container);
    }
    
    // Measuring makes the browser do layout. A click can change the side items
    // several times, so wait until the next frame, to only do it once and not
    // delay the response to the click.
    const sidebarColumn = sideItemColumnRef.current;
    const positioningFrame = requestAnimationFrame(() => positionSideItems(sidebarColumn, displayContext));
    
    // Use a ResizeObserver to watch for size-changes of side-item containers
    const resizeObserver = new ResizeObserver((entries) => {
      if (placementContext) {
        for (let entry of entries) {
          placementContext.resizeItem(entry.target as HTMLElement, entry.contentRect.height);
        }
      }
    });
    for (const sideItem of displayContext.sideItems) {
      resizeObserver.observe(sideItem.container);
    }
    return () => {
      cancelAnimationFrame(positioningFrame);
      resizeObserver.disconnect();
    };
  }, [displayContext, placementContext]);

  return useMemo(() => <div
    className={classes.sidebar}
    ref={sideItemColumnRef}
  />, [classes]);
}

export const SideItem = ({options, children, anchorEl}: {
  options?: Partial<SideItemOptions>,
  children: React.ReactNode,
  anchorEl?: HTMLElement|null,
}) => {
  const placementContext = useContext(SideItemsPlacementContext);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement|null>(null);
  const mergedOptions: SideItemOptions = {...defaultSideItemOptions, ...options};
  
  useEffect(() => {
    const anchor = anchorEl ?? anchorRef.current;
    if (placementContext && anchor) {
      setPortalContainer(placementContext.addSideItem(anchor, mergedOptions));
      
      return () => {
        placementContext.removeSideItem(anchor);
        setPortalContainer(null);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placementContext, anchorEl, mergedOptions.format, mergedOptions.offsetTop, mergedOptions.measuredElement]);

  if (!placementContext) {
    return null;
  }

  if (anchorEl) {
    return <>{portalContainer && createPortal(children, portalContainer)}</>;
  }

  return <span ref={anchorRef}>
    {portalContainer && createPortal(children, portalContainer)}
  </span>
}

export const useHasSideItemsSidebar = (): boolean => {
  return !!useContext(SideItemsPlacementContext);
}

/** Returns a function which has the side items positioned again. Null if there aren't any side items here. */
export const useRemeasureSideItems = (): (() => void) | null => {
  const ctx = useContext(SideItemsPlacementContext);
  return ctx?.remeasure ?? null;
}

export const useSideItemsFocus = (): ((anchorEl: HTMLElement | null) => void) | null => {
  const ctx = useContext(SideItemsPlacementContext);
  return ctx?.setFocusedAnchor ?? null;
}

interface SideItemsScopeProps {
  children: React.ReactNode
  enabled: boolean
}

export const SideItemsScope = ({children, enabled}: SideItemsScopeProps) => {
  const placementContext = useContext(SideItemsPlacementContext);
  const displayContext = useSelectableContext(SideItemsDisplayContext);

  return <SideItemsPlacementContext.Provider value={enabled ? placementContext : null}>
    <SideItemsDisplayContext.Provider value={enabled ? displayContext : null}>
      {children}
    </SideItemsDisplayContext.Provider>
  </SideItemsPlacementContext.Provider>
}

export const NoSideItems = ({children}: {
  children: React.ReactNode
}) => {
  // Unlike a disabled SideItemsScope, this doesn't rerender when side items change
  return <SideItemsPlacementContext.Provider value={null}>
    <SideItemsDisplayContext.Provider value={null}>
      {children}
    </SideItemsDisplayContext.Provider>
  </SideItemsPlacementContext.Provider>
}

