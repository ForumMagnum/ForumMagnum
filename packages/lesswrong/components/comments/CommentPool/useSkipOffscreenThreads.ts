import { useEffect, useRef, type RefObject } from "react";
import { useRemeasureSideItems } from "@/components/contents/SideItems";

/** Set on threads that the browser can skip rendering. An attribute rather than a class because React would overwrite a class. */
export const offscreenThreadAttribute = "data-offscreen-thread";

const MIN_THREADS = 20;
/** Threads are rendered from when they're within one screen of being visible */
const RENDERED_MARGIN = "100% 0px";

/** Embedded widgets change size once they've loaded, which they wouldn't do while they're skipped. Some of them only add their iframe later. */
function hasEmbeds(thread: Element): boolean {
  return thread.querySelector("iframe, .iframe-widget") !== null;
}

/**
 * On a page with hundreds of comments, whenever something changes size, like a
 * comment being expanded, the browser has to repaint everything that moved.
 * That makes clicks slow. So this marks the threads that are far from being
 * visible, for `content-visibility: auto` to be applied to.
 *
 * It isn't applied to every thread, although the browser would work out which
 * ones to skip, because it clips anything that sticks out of a thread and
 * breaks fixed positioning inside it, even in ones that aren't skipped. This
 * way, that never applies to a thread that's visible. Also, since threads have
 * been rendered before they're skipped, their real heights are known, so
 * skipping them doesn't move anything.
 *
 * The threads are the children of the container.
 */
export function useSkipOffscreenThreads(containerRef: RefObject<HTMLElement|null>, { threadCount, enabled }: {
  threadCount: number,
  enabled: boolean,
}) {
  const remeasureSideItems = useRemeasureSideItems();
  const observerRef = useRef<IntersectionObserver|null>(null);
  const isActive = enabled && threadCount >= MIN_THREADS;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isActive) return;

    const intersectionObserver = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.toggleAttribute(offscreenThreadAttribute, !isIntersecting && !hasEmbeds(target));
      }
      // Side items aren't positioned while what they're beside is skipped
      if (entries.some(({ isIntersecting }) => isIntersecting)) {
        remeasureSideItems?.();
      }
    }, { rootMargin: RENDERED_MARGIN });
    observerRef.current = intersectionObserver;

    // The height of a skipped thread is from when it was last rendered, so if
    // it might have changed, the thread has to be rendered again. Observing it
    // again makes the observer report on it again, after that's happened.
    const updateHeight = (thread: Element) => {
      if (!thread.hasAttribute(offscreenThreadAttribute)) return;
      thread.removeAttribute(offscreenThreadAttribute);
      intersectionObserver.unobserve(thread);
      intersectionObserver.observe(thread);
    };
    const updateAllHeights = () => Array.from(container.children).forEach(updateHeight);

    let width = container.clientWidth;
    const resizeObserver = new ResizeObserver(() => {
      if (container.clientWidth === width) return;
      width = container.clientWidth;
      updateAllHeights();
    });
    resizeObserver.observe(container);

    const handleImageLoaded = ({ target }: Event) => {
      const thread = Array.from(container.children).find(child => target instanceof Node && child.contains(target));
      if (thread) {
        updateHeight(thread);
      }
    };
    // Load events don't bubble, but they can be captured
    container.addEventListener("load", handleImageLoaded, { capture: true });
    document.fonts.addEventListener("loadingdone", updateAllHeights);

    return () => {
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener("load", handleImageLoaded, { capture: true });
      document.fonts.removeEventListener("loadingdone", updateAllHeights);
      observerRef.current = null;
      for (const thread of container.children) {
        thread.removeAttribute(offscreenThreadAttribute);
      }
    };
  }, [containerRef, isActive, remeasureSideItems]);

  // Threads can be added, removed or replaced by any render. Observing one
  // that's already being observed has no effect.
  useEffect(() => {
    for (const thread of containerRef.current?.children ?? []) {
      observerRef.current?.observe(thread);
    }
  });
}
