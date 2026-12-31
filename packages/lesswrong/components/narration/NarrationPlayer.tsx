"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import classNames from "classnames";
import { gql } from "@/lib/generated/gql-codegen";
import { useQuery } from "@/lib/crud/useQuery";
import { useStyles } from "@/components/hooks/useStyles";
import { useLocalStorageState } from "@/components/hooks/useLocalStorageState";
import ForumIcon from "@/components/common/ForumIcon";
import Loading from "@/components/vulcan-core/Loading";
import {
  AUTHOR_NARRATION_VOICE,
  DEFAULT_NARRATION_MODEL_ID,
  type NarrationListenerSettings,
} from "@/lib/narration/narrationTypes";
import { findNarrationComment } from "./narrationComments";
import { narrationHighlightStyles } from "./narrationHighlighting";
import { publishNarrationPlayerFootprint, useNarrationPlayerPlacement } from "./narrationPlayerLayout";
import { NARRATION_PLAYER_FLOATING_MARGIN, NARRATION_SCRUBBER_THUMB_SIZE, narrationPlayerStyles } from "./narrationPlayerStyles";
import type { NarrationPlayerPeekPlayerHandlers } from "./useNarrationPlayerPeek";
import { isNarrationInProgress, useNarrationPlayback, type NarrationItem } from "./useNarrationPlayback";
import { formatNarrationPlaybackRate, narrationPlaybackRates, useNarrationPlaybackRate } from "./useNarrationPlaybackRate";
import { useNarrationSkipSettings } from "./useNarrationSkipSettings";
import NarrationSettingsPanel, { type NarrationOptions } from "./NarrationSettingsPanel";
import NarrationSkipIcon from "./NarrationSkipIcon";

const NarrationOptionsQuery = gql(`
  query NarrationOptionsQuery {
    narrationOptions {
      voices {
        voiceId
        name
        description
        previewUrl
      }
      adminOptions {
        voices {
          voiceId
          name
          description
          previewUrl
        }
        models {
          modelId
          name
        }
      }
    }
  }
`);

const SKIP_BACK_MS = 15_000;
const SKIP_FORWARD_MS = 30_000;

const BUTTON_CLASSES = "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-none p-0 [font-family:inherit] transition-[background-color,color] duration-120 ease-out disabled:cursor-default disabled:opacity-40";
const PLAIN_BUTTON_CLASSES = classNames(BUTTON_CLASSES, "bg-transparent text-grey-alpha/50 hover:not-disabled:bg-grey-alpha/7 hover:not-disabled:text-normal");
const SKIP_BUTTON_CLASSES = classNames(PLAIN_BUTTON_CLASSES, "[&_svg]:size-6");
const TOOL_BUTTON_CLASSES = classNames(PLAIN_BUTTON_CLASSES, "sm:size-[30px] [&_svg]:size-5");
const SOURCE_OPTION_CLASSES = "cursor-pointer rounded-full border-none px-2.5 py-[3px] [font-family:inherit] text-[12px] font-semibold transition-[background-color,color] duration-120 ease-out hover:text-normal";
const SOURCE_OPTION_CHOSEN_CLASSES = "bg-panel-default text-normal shadow-[0_1px_2px_light-dark(rgba(0,0,0,0.15),rgba(0,0,0,0.5))]";
const TIME_CLASSES = "min-w-10 shrink-0 text-center text-[12px] text-dim tabular-nums sm:min-w-0 sm:text-[11px] sm:leading-3.5";

function formatTime(timeMs: number): string {
  const totalSeconds = Math.floor(timeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/**
 * How much of the scrubber's rail to fill, as a CSS length: up to the middle
 * of the thumb, which goes from half its width inside one end of the rail to
 * half its width inside the other.
 */
function getScrubberFillWidth(positionMs: number, durationMs: number|null): string {
  if (!durationMs) {
    return "0%";
  }
  const fraction = Math.min(positionMs / durationMs, 1);
  return `calc(${NARRATION_SCRUBBER_THUMB_SIZE / 2}px + ${fraction} * (100% - ${NARRATION_SCRUBBER_THUMB_SIZE}px))`;
}

function parseStoredSettings(storedSettings: string|undefined): NarrationListenerSettings|null {
  if (!storedSettings) {
    return null;
  }
  try {
    const { postVoiceId, commentVoiceId, modelId }: Partial<NarrationListenerSettings> = JSON.parse(storedSettings);
    const isComplete = typeof postVoiceId === "string" && typeof commentVoiceId === "string" && typeof modelId === "string";
    return isComplete ? { postVoiceId, commentVoiceId, modelId } : null;
  } catch {
    return null;
  }
}

/** Says which comment is being read. Nothing is shown for the post, since that's what the player was opened for. */
function getNowReadingLabel(item: NarrationItem): string|null {
  if (item.type === "post") {
    return null;
  }
  const comment = findNarrationComment(item.place, item.commentId)?.comment;
  const kindOfComment = comment?.answer ? "Answer" : "Comment";
  const authorName = comment?.user?.displayName;
  return authorName ? `${kindOfComment} by ${authorName}` : kindOfComment;
}

function keepIfOffered(storedValue: string|undefined, choices: ReadonlySet<string>, defaultValue: string): string {
  return storedValue !== undefined && choices.has(storedValue) ? storedValue : defaultValue;
}

/**
 * What to read things in: for each setting, what this browser last used if
 * that's still one of the choices, and otherwise the default. Posts are read
 * in the first of the voices unless another is chosen, and comments in their
 * authors' voices. Null until the choices are known.
 */
function resolveSettings(storedSettings: NarrationListenerSettings|null, options: NarrationOptions|undefined): NarrationListenerSettings|null {
  const defaultPostVoice = options?.voices.at(0);
  if (!options || !defaultPostVoice) {
    return null;
  }
  const voiceIds = [...options.voices, ...(options.adminOptions?.voices ?? [])].map(voice => voice.voiceId);
  const voiceChoices = new Set([...voiceIds, AUTHOR_NARRATION_VOICE]);
  const modelIds = new Set(options.adminOptions?.models.map(model => model.modelId));
  return {
    postVoiceId: keepIfOffered(storedSettings?.postVoiceId, voiceChoices, defaultPostVoice.voiceId),
    commentVoiceId: keepIfOffered(storedSettings?.commentVoiceId, voiceChoices, AUTHOR_NARRATION_VOICE),
    modelId: keepIfOffered(storedSettings?.modelId, modelIds, DEFAULT_NARRATION_MODEL_ID),
  };
}

const NarrationPlayer = ({ postId, postHasBody, recording, isPinned, onPin, onClose, peekHandlers }: {
  postId: string
  /** Whether the post has any text of its own. A shortform container usually doesn't, and then narration is of its comments only. */
  postHasBody: boolean
  /** The recording of someone reading the post aloud, if there is one. It's what the post is heard from unless the listener chooses generated speech. */
  recording: NarrationRecordingFragment|null
  /** Whether the player stays open. If not, it's only showing while the pointer is on it or on its button (see useNarrationPlayerPeek). */
  isPinned: boolean
  onPin: () => void
  onClose: () => void
  peekHandlers: NarrationPlayerPeekPlayerHandlers
}) => {
  const classes = useStyles(narrationPlayerStyles);
  useStyles(narrationHighlightStyles);

  const { data: optionsData, error: optionsError } = useQuery(NarrationOptionsQuery, { ssr: false });
  const options = optionsData?.narrationOptions;

  const { narrationVoiceSettings, setNarrationVoiceSettings } = useLocalStorageState("narrationVoiceSettings", key => key, "");
  const settings = useMemo(
    () => resolveSettings(parseStoredSettings(narrationVoiceSettings), options),
    [narrationVoiceSettings, options],
  );

  const { skipSettings, setSkipSettings } = useNarrationSkipSettings();

  const rootRef = useRef<HTMLDivElement|null>(null);
  const placement = useNarrationPlayerPlacement();
  useEffect(() => {
    const root = rootRef.current;
    if (!root || placement === "topRight") {
      return;
    }
    const marginBelow = placement === "bottomRight" ? NARRATION_PLAYER_FLOATING_MARGIN : 0;
    const publishFootprint = () => publishNarrationPlayerFootprint({ placement, topEdge: root.offsetHeight + marginBelow });
    publishFootprint();
    const resizeObserver = new ResizeObserver(publishFootprint);
    resizeObserver.observe(root);
    return () => {
      resizeObserver.disconnect();
      publishNarrationPlayerFootprint(null);
    };
  }, [placement]);

  const [showSettings, setShowSettings] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [hearsRecording, setHearsRecording] = useState(true);
  const [scrubPositionMs, setScrubPositionMs] = useState<number|null>(null);

  const { playbackRate, setPlaybackRate } = useNarrationPlaybackRate();

  const playback = useNarrationPlayback({
    postId,
    postHasBody,
    settings,
    recording: hearsRecording ? recording : null,
    skipSettings,
    autoScroll,
    playbackRate,
  });
  const { phase, positionMs, durationMs } = playback;
  const nowReadingLabel = getNowReadingLabel(playback.currentItem);
  const isPlayingOrLoading = isNarrationInProgress(phase);

  // However playback was started (the play button, the scrubber, a
  // double-click on the page), the player then stays until it's closed
  useEffect(() => {
    if (isPlayingOrLoading && !isPinned) {
      onPin();
    }
  }, [isPlayingOrLoading, isPinned, onPin]);

  const commitScrub = () => {
    if (scrubPositionMs !== null) {
      playback.seekTo(scrubPositionMs);
      setScrubPositionMs(null);
    }
  };

  const shownPositionMs = scrubPositionMs ?? Math.min(positionMs, durationMs ?? positionMs);
  const durationLabel = durationMs === null
    ? "--:--"
    : `${playback.durationIsEstimated ? "~" : ""}${formatTime(durationMs)}`;
  const errorMessage = playback.errorMessage ?? optionsError?.message ?? null;
  const waitingFor = playback.statusMessage ?? (settings || optionsError ? null : "Loading voices…");
  const statusMessage = errorMessage ? null : waitingFor;
  const playButtonLabel = isPlayingOrLoading ? "Pause" : "Play";

  return <div
    ref={rootRef}
    className={classNames(
      "text-[13px] text-normal",
      // A card, in either of the places where it floats. Post pages have a
      // right-hand margin at least this wide at the widths where the player
      // goes at the top right, which it fits inside.
      "sm:w-[276px] sm:rounded-[14px] sm:border sm:border-grey-alpha/9 sm:bg-panel-default sm:shadow-[0_1px_2px_light-dark(rgba(0,0,0,0.06),rgba(0,0,0,0.4)),0_12px_32px_light-dark(rgba(0,0,0,0.12),rgba(0,0,0,0.5))]",
      "sm:max-lg:fixed sm:max-lg:right-3 sm:max-lg:bottom-3 sm:max-lg:z-narration-player",
      // LWPostsPageHeader puts the player in a strip down the right-hand edge
      // of the page, which starts under the buttons at the top of the post.
      // The player scrolls with the page from there until it reaches the top
      // of the screen, and stays there for the rest of the page. When the
      // site's header slides back in above it, it moves down to make room,
      // at the same speed, and back up when the header goes.
      "lg:sticky lg:top-[calc(var(--header-pinned,0)_*_var(--header-height)_+_12px)] lg:transition-[top] lg:duration-200 lg:ease-in-out",
      // The strip lets clicks through to what's under it
      "lg:pointer-events-auto",
      // So that the settings can go below the controls (see
      // NarrationSettingsPanel), which then stay where they are when the
      // settings open
      "lg:flex lg:flex-col",
      // Docked across the bottom of the screen, as part of the same panel as
      // the bottom bar that post pages have on phones (PostsBottomBar), which
      // it sits on top of: when the bar slides away, the player moves down
      // into its place.
      "max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-narration-player max-sm:transform-[translateY(calc(-1_*_var(--posts-bottom-bar-shown,0)_*_var(--header-height)))] max-sm:bg-page-active-area-background max-sm:shadow-[0_-2px_8px_--alpha(var(--lw-color-grey-alpha)/10%)] max-sm:transition-transform max-sm:duration-200 max-sm:ease-in-out",
    )}
    role="region"
    aria-label="Post narration"
    {...peekHandlers}
  >
    <audio ref={playback.audioRef} preload="auto" {...playback.audioEventHandlers} />

    {showSettings && settings && options && <NarrationSettingsPanel
      options={options}
      settings={settings}
      onApply={newSettings => setNarrationVoiceSettings(JSON.stringify(newSettings))}
      onClose={() => setShowSettings(false)}
      skipSettings={skipSettings}
      setSkipSettings={setSkipSettings}
      autoScroll={autoScroll}
      setAutoScroll={setAutoScroll}
    />}

    {nowReadingLabel && <div className="truncate px-4 pt-2 text-[12px] text-dim sm:px-3 sm:pt-2.5">{nowReadingLabel}</div>}
    <div className={classNames(
      // The timeline has a row to itself, above the buttons. Floating, the play
      // button is in the middle of the row below, with the speed at one side of
      // it and the settings and close buttons at the other.
      "flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-3 py-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-y-1 sm:pt-3 sm:pb-2.5",
      // A post that someone has been recorded reading has a switch between that
      // recording and generated speech. Floating, it has a row to itself.
      recording
        ? "sm:[grid-template-areas:'timeline_timeline_timeline'_'speed_transport_tools'_'source_source_source']"
        : "sm:[grid-template-areas:'timeline_timeline_timeline'_'speed_transport_tools']",
    )}>
      <div className="flex items-center gap-1.5 sm:gap-2 sm:[grid-area:transport]">
        <button
          type="button"
          className={SKIP_BUTTON_CLASSES}
          onClick={() => playback.skip(-SKIP_BACK_MS)}
          disabled={durationMs === null}
          aria-label="Back 15 seconds"
          title="Back 15 seconds"
        >
          <NarrationSkipIcon direction="back" seconds={SKIP_BACK_MS / 1000} />
        </button>
        <button
          type="button"
          className={classNames(
            BUTTON_CLASSES,
            "bg-primary-main text-always-white hover:not-disabled:bg-primary-dark sm:size-[38px] [&_svg]:size-5 sm:[&_svg]:size-[22px]",
          )}
          onClick={isPlayingOrLoading ? playback.pause : playback.play}
          disabled={!settings}
          aria-label={playButtonLabel}
          aria-busy={!!statusMessage}
          title={statusMessage ?? playButtonLabel}
        >
          {statusMessage
            ? <Loading
              // Takes the place of the play button's icon while there's something to
              // wait for. The site's loading indicator is wider than the button, so it's
              // scaled down to fit. Its own white turns dark in dark mode, which the
              // button doesn't.
              className="shrink-0 scale-60 [&_div]:bg-always-white!"
            />
            : <ForumIcon icon={playButtonLabel} className={classNames(
              // The circle that the three tips of the play icon's triangle lie on is
              // centred 1.6 units left of the middle of the icon's 24-unit viewBox. This
              // moves it onto the middle of the button, so that the tips are all the same
              // distance from the button's edge.
              !isPlayingOrLoading && "translate-x-[6.67%]",
            )} />
          }
        </button>
        <button
          type="button"
          className={SKIP_BUTTON_CLASSES}
          onClick={() => playback.skip(SKIP_FORWARD_MS)}
          disabled={durationMs === null}
          aria-label="Forward 30 seconds"
          title="Forward 30 seconds"
        >
          <NarrationSkipIcon direction="forward" seconds={SKIP_FORWARD_MS / 1000} />
        </button>
      </div>

      <div
        // Floating, the times go under the two ends of the scrubber, rather than beside it
        className="-order-1 flex min-w-0 flex-[1_1_100%] items-center gap-2 sm:grid sm:grid-cols-[1fr_1fr] sm:gap-0 sm:[grid-area:timeline] sm:[grid-template-areas:'scrubber_scrubber'_'elapsed_duration']"
      >
        <span className={classNames(TIME_CLASSES, "sm:justify-self-start sm:[grid-area:elapsed]")}>{formatTime(shownPositionMs)}</span>
        <div className="relative h-5 min-w-[60px] grow sm:[grid-area:scrubber]">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-grey-alpha/14">
            <div className="h-full rounded-[inherit] bg-primary-main" style={{ width: getScrubberFillWidth(shownPositionMs, durationMs) }} />
          </div>
          <input
            className={classes.scrubberInput}
            type="range"
            min={0}
            max={durationMs ?? 0}
            value={shownPositionMs}
            onChange={event => setScrubPositionMs(Number(event.target.value))}
            onPointerUp={commitScrub}
            onKeyUp={commitScrub}
            onBlur={commitScrub}
            disabled={durationMs === null}
            aria-label="Position in narration"
            aria-valuetext={`${formatTime(shownPositionMs)} of ${durationLabel}`}
          />
        </div>
        <span className={classNames(TIME_CLASSES, "sm:justify-self-end sm:[grid-area:duration]")}>{durationLabel}</span>
      </div>

      {recording && <div className="flex shrink-0 rounded-full bg-grey-alpha/6 p-0.5 sm:mt-0.5 sm:justify-self-center sm:[grid-area:source]" role="group" aria-label="What to hear the post in">
        <button
          type="button"
          className={classNames(
            SOURCE_OPTION_CLASSES,
            hearsRecording ? SOURCE_OPTION_CHOSEN_CLASSES : "bg-transparent text-dim",
          )}
          onClick={() => setHearsRecording(true)}
          aria-pressed={hearsRecording}
          title="A recording of a person reading this post"
        >
          Human
        </button>
        <button
          type="button"
          className={classNames(
            SOURCE_OPTION_CLASSES,
            hearsRecording ? "bg-transparent text-dim" : SOURCE_OPTION_CHOSEN_CLASSES,
          )}
          onClick={() => setHearsRecording(false)}
          aria-pressed={!hearsRecording}
          title="Generated speech"
        >
          AI
        </button>
      </div>}
      <select
        className={classNames(
          // A <select> without the browser's drawing of one: just the speed, which
          // opens the usual menu when it's clicked
          "ml-auto min-w-[34px] shrink-0 cursor-pointer appearance-none rounded-full border-none bg-grey-alpha/6 px-2 py-[5px] text-center [font-family:inherit] text-[12px] font-semibold text-normal tabular-nums transition-[background-color] duration-120 ease-out [text-align-last:center] hover:bg-grey-alpha/11 sm:ml-0 sm:justify-self-start sm:[grid-area:speed]",
          // Makes it as wide as the speed that's chosen, rather than the widest of
          // them, in the browsers that have this
          "field-sizing-content",
        )}
        value={playbackRate}
        onChange={event => setPlaybackRate(Number(event.target.value))}
        aria-label="Playback speed"
      >
        {narrationPlaybackRates.map(rate => <option key={rate} value={rate}>{formatNarrationPlaybackRate(rate)}</option>)}
      </select>
      <div className="flex items-center gap-0.5 sm:justify-self-end sm:[grid-area:tools]">
        <button
          type="button"
          className={TOOL_BUTTON_CLASSES}
          onClick={() => setShowSettings(!showSettings)}
          disabled={!settings}
          aria-label="Voice settings"
          aria-expanded={showSettings}
          title="Voice settings"
        >
          <ForumIcon icon="Sliders" />
        </button>
        <button type="button" className={TOOL_BUTTON_CLASSES} onClick={onClose} aria-label="Close narration" title="Close">
          <ForumIcon icon="Close" />
        </button>
      </div>
    </div>

    <div
      // Says what the spinner is for, to screen readers
      className="absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]"
      role="status"
    >{statusMessage}</div>
    {errorMessage && <div className="px-4 pb-2 wrap-anywhere text-error2" role="alert">{errorMessage}</div>}
  </div>;
};

export default NarrationPlayer;
