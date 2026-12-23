import { useCallback, useState } from "react";

const TRIGGER_ZONE_MARGIN = "25%";
const LOOKAHEAD_ZONE_MARGIN = "150%";
const SMALLEST_VISIBLE_FRACTION = 0.0001;

interface PreloadObservers {
  lookaheadZone: IntersectionObserver,
  triggerZone: IntersectionObserver,
}

const preloadCallbacks = new Map<Element, () => void>();
const scrollPositionWhenSeenOutsideTriggerZone = new Map<Element, number>();
const elementsInLookaheadZone = new Set<Element>();
let preloadObservers: PreloadObservers|null = null;

function createZoneObserver(callback: IntersectionObserverCallback, verticalMargin: string) {
  return new IntersectionObserver(callback, {
    rootMargin: `${verticalMargin} 0px`,
    threshold: [0, SMALLEST_VISIBLE_FRACTION],
  });
}

/**
 * `isIntersecting` is also true for an element that only touches the edge of
 * what's visible, like the contents of a container that's collapsed to zero
 * height. In that case the ratio is 0, and the observer reports the element
 * again when the container is expanded, because of the second threshold.
 * (Elements that don't have an area have a ratio of 1 if they're intersecting.)
 */
function isInZone(entry: IntersectionObserverEntry): boolean {
  return entry.intersectionRatio > 0;
}

/**
 * The browser runs the callbacks of a page's observers in the order the
 * observers were created, so creating the lookahead observer first means that
 * `elementsInLookaheadZone` is up to date when `onTriggerZoneChange` reads it.
 */
function getPreloadObservers(): PreloadObservers {
  preloadObservers ??= {
    lookaheadZone: createZoneObserver(onLookaheadZoneChange, LOOKAHEAD_ZONE_MARGIN),
    triggerZone: createZoneObserver(onTriggerZoneChange, TRIGGER_ZONE_MARGIN),
  };
  return preloadObservers;
}

function stopObserving(element: Element) {
  const { lookaheadZone, triggerZone } = getPreloadObservers();
  lookaheadZone.unobserve(element);
  triggerZone.unobserve(element);
  preloadCallbacks.delete(element);
  scrollPositionWhenSeenOutsideTriggerZone.delete(element);
  elementsInLookaheadZone.delete(element);
}

function preload(element: Element) {
  const onPreload = preloadCallbacks.get(element);
  if (!onPreload) {
    throw new Error("Tried to preload an element that isn't being observed");
  }
  stopObserving(element);
  onPreload();
}

/**
 * An observer can still report an element after `unobserve`, if the report was
 * already queued, so both callbacks ignore elements that have no preload
 * callback.
 */
function onLookaheadZoneChange(entries: IntersectionObserverEntry[]) {
  for (const entry of entries) {
    const { target } = entry;
    if (isInZone(entry) && preloadCallbacks.has(target)) {
      elementsInLookaheadZone.add(target);
    } else {
      elementsInLookaheadZone.delete(target);
    }
  }
}

/**
 * An element can also enter the trigger zone without any scrolling, when the
 * layout around it shifts while the page loads. So what counts as arriving by
 * scrolling is that the page's scroll position is different from what it was
 * when the element was outside the zone.
 */
function onTriggerZoneChange(entries: IntersectionObserverEntry[]) {
  const scrollPosition = window.scrollY;
  let arrivedByScrolling = false;
  for (const entry of entries) {
    const { target } = entry;
    if (!preloadCallbacks.has(target)) {
      continue;
    }
    if (isInZone(entry)) {
      const scrollPositionWhenOutside = scrollPositionWhenSeenOutsideTriggerZone.get(target);
      arrivedByScrolling ||= scrollPositionWhenOutside !== undefined && scrollPositionWhenOutside !== scrollPosition;
      preload(target);
    } else {
      scrollPositionWhenSeenOutsideTriggerZone.set(target, scrollPosition);
    }
  }
  if (arrivedByScrolling) {
    for (const element of [...elementsInLookaheadZone]) {
      preload(element);
    }
  }
}

function observeForPreload(element: Element, onPreload: () => void) {
  const { lookaheadZone, triggerZone } = getPreloadObservers();
  preloadCallbacks.set(element, onPreload);
  lookaheadZone.observe(element);
  triggerZone.observe(element);
  return () => stopObserving(element);
}

/**
 * For data that an element only needs once the user can see it (eg what a
 * link shows when hovered): `shouldPreload` becomes true when the element
 * that `ref` is attached to gets close to the viewport, and stays true.
 *
 * There are two zones around the viewport, a small one and a large one. An
 * element that is inside the small one when it's first laid out preloads by
 * itself, so that loading a page fetches only what is on screen. An element
 * that is scrolled into the small one preloads together with everything in the
 * large one. That way the preloads triggered by scrolling start in the same
 * tick and share a GraphQL request, about once per screen scrolled, where a
 * single zone would produce a request for each element as it came into range.
 */
export function usePreloadNearViewport<T extends Element>() {
  const [shouldPreload, setShouldPreload] = useState(false);
  const ref = useCallback((element: T) => observeForPreload(element, () => setShouldPreload(true)), []);
  return { ref, shouldPreload };
}
