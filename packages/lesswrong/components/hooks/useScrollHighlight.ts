import { useCallback, useEffect, useRef, useState } from "react";
import isEqual from 'lodash/isEqual';
import { isServer } from "../../lib/executionEnvironment";
import { getCurrentSectionMark, getLandmarkY, ScrollHighlightLandmark } from "@/lib/scrollUtils";

const useStableLandmarks = (landmarks: ScrollHighlightLandmark[]) => {
  const landmarksRef = useRef(landmarks);

  if (!isEqual(landmarksRef.current, landmarks)) {
    landmarksRef.current = landmarks;
  }

  return landmarksRef.current;
};

function isDisplayed(element: HTMLElement): boolean {
  return element.getClientRects().length > 0;
}

/**
 * Find the last landmark in the list that's above `y`.
 */
function findLastLandmarkAbove(landmarks: ScrollHighlightLandmark[], y: number): ScrollHighlightLandmark|null {
  return landmarks.findLast(landmark => {
    const landmarkY = getLandmarkY(landmark);
    return !!landmarkY && landmarkY < y;
  }) ?? null;
}

/**
 * Like `findLastLandmarkAbove`, but only measures a few of the landmarks, by
 * relying on them being sorted by Y-position to do a binary search. Landmarks
 * that aren't on the page, or are inside something that's hidden, don't have a
 * position, so they're skipped.
 */
function findLastSortedLandmarkAbove(landmarks: ScrollHighlightLandmark[], y: number): ScrollHighlightLandmark|null {
  let found: ScrollHighlightLandmark|null = null;
  let start = 0;
  let end = landmarks.length;

  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    let index = middle;
    let element: HTMLElement|null = null;
    for (; index < end; index++) {
      element = document.getElementById(landmarks[index].elementId);
      if (element && isDisplayed(element)) break;
    }

    const landmarkY = (index < end && element) ? getLandmarkY(landmarks[index], element) : null;
    if (landmarkY !== null && landmarkY < y) {
      found = landmarks[index];
      start = index + 1;
    } else {
      end = middle;
    }
  }

  return found;
}

/**
 * Takes a list of element IDs (the ID attributes of DOM nodes), sorted by
 * Y-position in the page. Attaches event handlers to listen for scroll
 * events on the page. If `landmarks` is empty, returns null. If the scroll
 * position is above all of the elements passed, returns "above"; if below
 * all of the elements passed, returns "below".
 *
 * (This is mainly used for table of contents.)
 *
 * This measures the landmarks on every scroll event. If there can be a lot of
 * them, eg one per comment, pass `isSorted` so that it doesn't have to measure
 * all of them. They have to be exactly in order for that.
 */
export function useScrollHighlight(landmarks: ScrollHighlightLandmark[], { isSorted = false }: { isSorted?: boolean } = {}): {
  landmarkName: string|"above"|"below"|null
} {
  const [currentLandmark,setCurrentSection] = useState<string|null>("above");
  const stableLandmarks = useStableLandmarks(landmarks);

  const getCurrentSection = useCallback((): string|null => {
    if (isServer)
      return null;
    if (!stableLandmarks)
      return null;

    // The current section is whichever section a spot 1/3 of the way down the
    // window is inside. So the selected section is the section whose heading's
    // Y is as close to the 1/3 mark as possible without going over.
    const findLast = isSorted ? findLastSortedLandmarkAbove : findLastLandmarkAbove;
    return findLast(stableLandmarks, getCurrentSectionMark())?.elementId ?? "above";
  }, [stableLandmarks, isSorted]);

  const updateHighlightedSection = useCallback(() => {
    let newCurrentSection = getCurrentSection();
    setCurrentSection(newCurrentSection);
  }, [getCurrentSection]);

  useEffect(() => {
    window.addEventListener('scroll', updateHighlightedSection);
    updateHighlightedSection();
    
    return () => {
      window.removeEventListener('scroll', updateHighlightedSection);
    };
  }, [updateHighlightedSection]);
  
  return {
    landmarkName: currentLandmark
  };
}
