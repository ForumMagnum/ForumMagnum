import sumBy from "lodash/sumBy";
import { PANGRAM_HUMAN_LABEL } from "./constants";

interface PangramConfidenceWindow {
  startIndex: number;
  endIndex: number;
  label?: string | null;
  confidence?: string | null;
}

interface PangramConfidenceBreakdown {
  high: number;
  medium: number;
  low: number;
}

function getWindowLength(window: PangramConfidenceWindow): number {
  return window.endIndex - window.startIndex;
}

export function getPangramConfidenceBreakdown(windows: PangramConfidenceWindow[] | null | undefined): PangramConfidenceBreakdown | null {
  if (!windows?.length || windows.some(w => !w.label || !w.confidence)) return null;

  const totalLength = sumBy(windows, getWindowLength);
  if (totalLength <= 0) return null;

  const aiWindows = windows.filter(w => w.label !== PANGRAM_HUMAN_LABEL);
  const getFraction = (confidence: string) =>
    sumBy(aiWindows.filter(w => w.confidence === confidence), getWindowLength) / totalLength;

  return {
    high: getFraction("High"),
    medium: getFraction("Medium"),
    low: getFraction("Low"),
  };
}
