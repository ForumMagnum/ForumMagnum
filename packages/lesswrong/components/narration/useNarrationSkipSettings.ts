import { useCallback, useMemo } from "react";
import { useLocalStorageState } from "@/components/hooks/useLocalStorageState";
import type { NarrationSkipSettings } from "./narrationSkipping";

/** What this browser's listener has chosen not to hear, which is nothing until they say so */
export function useNarrationSkipSettings(): {
  skipSettings: NarrationSkipSettings
  setSkipSettings: (skipSettings: NarrationSkipSettings) => void
} {
  const { narrationSkipsImages, setNarrationSkipsImages } = useLocalStorageState("narrationSkipsImages", key => key, "false");
  const { narrationSkipsFootnotes, setNarrationSkipsFootnotes } = useLocalStorageState("narrationSkipsFootnotes", key => key, "false");

  const skipSettings = useMemo((): NarrationSkipSettings => ({
    skipsImages: narrationSkipsImages === "true",
    skipsFootnotes: narrationSkipsFootnotes === "true",
  }), [narrationSkipsImages, narrationSkipsFootnotes]);
  const setSkipSettings = useCallback(({ skipsImages, skipsFootnotes }: NarrationSkipSettings) => {
    setNarrationSkipsImages(String(skipsImages));
    setNarrationSkipsFootnotes(String(skipsFootnotes));
  }, [setNarrationSkipsImages, setNarrationSkipsFootnotes]);
  return { skipSettings, setSkipSettings };
}
