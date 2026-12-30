import { defineStyles } from "@/components/hooks/useStyles";
import { narrationDockHeight, NARRATION_PLAYER_DOCKED_CLASS } from "./narrationPlayerLayout";

export const NARRATION_PLAYER_FLOATING_MARGIN = 12;
/** The height of the part of the scrubber that takes clicks, which is taller than the rail drawn inside it */
const SCRUBBER_HEIGHT = 20;
/** The diameter of the scrubber's thumb */
export const NARRATION_SCRUBBER_THUMB_SIZE = 12;

const scrubberTrack = {
  height: SCRUBBER_HEIGHT,
  background: "transparent",
  border: "none",
};

export const narrationPlayerStyles = defineStyles("NarrationPlayer", (theme: ThemeType) => {
  // The scrubber is a range input with the browser's own drawing of it turned
  // off, on top of a rail that's drawn separately. Only its thumb is visible.
  // Chrome and Firefox name the parts differently, and a rule that names both
  // is ignored by each, so each part is styled twice.
  const scrubberThumb = (marginTop: number) => ({
    marginTop,
    appearance: "none",
    boxSizing: "border-box",
    width: NARRATION_SCRUBBER_THUMB_SIZE,
    height: NARRATION_SCRUBBER_THUMB_SIZE,
    border: "none",
    borderRadius: "50%",
    background: theme.palette.primary.main,
  });

  return {
    "@global": {
      // So that the end of the page can be scrolled clear of the docked player
      [`body.${NARRATION_PLAYER_DOCKED_CLASS}`]: {
        paddingBottom: narrationDockHeight,
      },
    },
    scrubberInput: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      margin: 0,
      padding: 0,
      appearance: "none",
      background: "transparent",
      cursor: "pointer",
      "&:disabled": {
        cursor: "default",
      },
      "&:focus-visible": {
        outline: `2px solid ${theme.palette.primary.main}`,
        outlineOffset: 2,
        borderRadius: 4,
      },
      "&::-webkit-slider-runnable-track": scrubberTrack,
      "&::-moz-range-track": scrubberTrack,
      "&::-webkit-slider-thumb": scrubberThumb((SCRUBBER_HEIGHT - NARRATION_SCRUBBER_THUMB_SIZE) / 2),
      "&::-moz-range-thumb": scrubberThumb(0),
      "&:disabled::-webkit-slider-thumb": {
        opacity: 0,
      },
      "&:disabled::-moz-range-thumb": {
        opacity: 0,
      },
    },
  };
});

export const NARRATION_PLAYER_SOURCE_OPTION_CLASSES = "cursor-pointer rounded-full border-none px-2.5 py-[3px] [font-family:inherit] text-[12px] font-semibold transition-[background-color,color] duration-120 ease-out hover:text-normal";
export const NARRATION_PLAYER_SOURCE_OPTION_CHOSEN_CLASSES = "bg-panel-default text-normal shadow-[0_1px_2px_light-dark(rgba(0,0,0,0.15),rgba(0,0,0,0.5))]";
export const NARRATION_PLAYER_ICON_BUTTON_CLASSES = "NarrationPlayer-iconButton flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 [font-family:inherit] text-grey-alpha/50 transition-[background-color,color] duration-120 ease-out hover:not-disabled:bg-grey-alpha/7 hover:not-disabled:text-normal disabled:cursor-default disabled:opacity-40 [&_svg]:size-5";
export const NARRATION_PLAYER_SKIP_BUTTON_CLASSES = "[&.NarrationPlayer-iconButton]:[&_svg]:size-6";
export const NARRATION_PLAYER_TIME_CLASSES = "min-w-10 shrink-0 text-center text-[12px] text-dim tabular-nums sm:min-w-0 sm:text-[11px] sm:leading-3.5";
