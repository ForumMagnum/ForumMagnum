"use client";
import React, { useRef, useState } from "react";
import classNames from "classnames";
import isEqual from "lodash/isEqual";
import ForumIcon from "@/components/common/ForumIcon";
import { useCurrentUser } from "@/components/common/withUser";
import { Link } from "@/lib/reactRouterWrapper";
import { AUTHOR_NARRATION_VOICE, type NarrationListenerSettings } from "@/lib/narration/narrationTypes";
import type { NarrationSkipSettings } from "./narrationSkipping";

const LABEL_CLASSES = "col-span-full mt-1 text-[12px] text-dim";

// A <select> without the browser's drawing of one. The arrow at its right
// is two gradients, so that it can take the text's color.
const SELECT_CLASSES = "w-full min-w-0 cursor-pointer appearance-none rounded-[8px] border-none bg-grey-alpha/6 bg-[linear-gradient(45deg,transparent_50%,currentColor_50%),linear-gradient(135deg,currentColor_50%,transparent_50%)] bg-size-[5px_5px] bg-position-[calc(100%_-_15px)_54%,calc(100%_-_10px)_54%] bg-no-repeat py-[7px] pr-7 pl-2.5 [font-family:inherit] [font-size:inherit] text-ellipsis text-normal transition-[background-color] duration-120 ease-out hover:bg-grey-alpha/11";

export interface NarrationVoiceOption {
  voiceId: string
  name: string
  description: string
  previewUrl: string
}

export interface NarrationModelOption {
  modelId: string
  name: string
}

export interface NarrationOptions {
  /** The voices that anyone can choose */
  voices: NarrationVoiceOption[]
  /** More voices, and the choice of model, which the server only gives to admins */
  adminOptions?: {
    voices: NarrationVoiceOption[]
    models: NarrationModelOption[]
  }|null
}

/** A choice of voice: one of the voices that everyone gets, the author's own, or (for admins) any of the rest */
const NarrationVoiceRow = ({ id, label, voiceId, setVoiceId, options, playVoicePreview }: {
  id: string
  label: string
  voiceId: string
  setVoiceId: (voiceId: string) => void
  options: NarrationOptions
  playVoicePreview: (previewUrl: string) => void
}) => {
  const adminVoices = options.adminOptions?.voices ?? [];
  const previewUrl = [...options.voices, ...adminVoices].find(voice => voice.voiceId === voiceId)?.previewUrl;

  return <>
    <label className={LABEL_CLASSES} htmlFor={id}>{label}</label>
    <select id={id} className={SELECT_CLASSES} value={voiceId} onChange={event => setVoiceId(event.target.value)}>
      {options.voices.map(voice => <option key={voice.voiceId} value={voice.voiceId}>{voice.name}</option>)}
      <option value={AUTHOR_NARRATION_VOICE}>Author</option>
      {adminVoices.length > 0 && <optgroup label="Admin options">
        {adminVoices.map(voice => <option key={voice.voiceId} value={voice.voiceId}>
          {voice.name} - {voice.description}
        </option>)}
      </optgroup>}
    </select>
    <button
      type="button"
      className="cursor-pointer rounded-full border-none bg-grey-alpha/6 px-3 py-[7px] [font-family:inherit] text-[12px] font-semibold text-normal transition-[background-color] duration-120 ease-out hover:not-disabled:bg-grey-alpha/11 disabled:cursor-default disabled:opacity-45"
      onClick={() => previewUrl && playVoicePreview(previewUrl)}
      disabled={!previewUrl}
      aria-label={`Preview ${label.toLowerCase()}`}
    >
      Preview
    </button>
  </>;
};

const NarrationCheckbox = ({ label, checked, setChecked }: {
  label: string
  checked: boolean
  setChecked: (checked: boolean) => void
}) => {
  return <label className="flex cursor-pointer items-center gap-1.5 [&_input]:m-0 [&_input]:accent-primary-main">
    <input type="checkbox" checked={checked} onChange={event => setChecked(event.target.checked)} />
    <span>{label}</span>
  </label>;
};

const NarrationSettingsPanel = ({ options, settings, onApply, onClose, skipSettings, setSkipSettings, autoScroll, setAutoScroll }: {
  options: NarrationOptions
  settings: NarrationListenerSettings
  onApply: (settings: NarrationListenerSettings) => void
  /** Closes the settings, leaving the player open */
  onClose: () => void
  /** These and autoScroll take effect as soon as they're changed, without being applied */
  skipSettings: NarrationSkipSettings
  setSkipSettings: (skipSettings: NarrationSkipSettings) => void
  autoScroll: boolean
  setAutoScroll: (autoScroll: boolean) => void
}) => {
  const currentUser = useCurrentUser();
  const [draft, setDraft] = useState(settings);
  const previewAudioRef = useRef<HTMLAudioElement|null>(null);
  const models = options.adminOptions?.models;

  const playVoicePreview = (previewUrl: string) => {
    previewAudioRef.current?.pause();
    const previewAudio = new Audio(previewUrl);
    previewAudioRef.current = previewAudio;
    void previewAudio.play();
  };

  return <div className={classNames(
    // Where the player is at the bottom of the screen, the settings open
    // above its controls. At the top right it hangs from the top of the
    // screen, and they open below.
    "grid grid-cols-[1fr_max-content] items-center gap-x-2 gap-y-1.5 overflow-y-auto border-b border-b-grey-alpha/10 px-3.5 pt-2.5 pb-3.5 lg:order-1 lg:border-t lg:border-b-0 lg:border-t-grey-alpha/10",
    // On a phone, the panel can be taller than what's left of the screen
    "max-h-[calc(100vh_-_200px)]",
  )}>
    <div className="col-span-full -mr-1.5 flex items-center justify-between">
      <span className="text-[14px] font-semibold">Settings</span>
      <button type="button" className="flex size-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-grey-alpha/50 hover:bg-grey-alpha/7 hover:text-normal [&_svg]:size-[18px]" onClick={onClose} aria-label="Close settings" title="Close settings">
        <ForumIcon icon="Close" />
      </button>
    </div>

    <NarrationVoiceRow
      id="narration-post-voice"
      label="Posts voice"
      voiceId={draft.postVoiceId}
      setVoiceId={postVoiceId => setDraft({ ...draft, postVoiceId })}
      options={options}
      playVoicePreview={playVoicePreview}
    />
    <NarrationVoiceRow
      id="narration-comment-voice"
      label="Comments voice"
      voiceId={draft.commentVoiceId}
      setVoiceId={commentVoiceId => setDraft({ ...draft, commentVoiceId })}
      options={options}
      playVoicePreview={playVoicePreview}
    />
    <div className="col-span-full text-[12px] leading-4 text-dim [&_a]:text-normal [&_a]:underline!">
      Each user is randomly assigned an ElevenLabs voice preset.
      {currentUser && <>{" "}<Link to="/account?highlightField=narrationVoiceId" target="_blank">Choose my voice</Link></>}
    </div>

    {models && <>
      <label className={LABEL_CLASSES} htmlFor="narration-model">Model (Admin)</label>
      <select
        id="narration-model"
        className={SELECT_CLASSES}
        value={draft.modelId}
        onChange={event => setDraft({ ...draft, modelId: event.target.value })}
      >
        {models.map(model => <option key={model.modelId} value={model.modelId}>{model.name}</option>)}
      </select>
      <span />
    </>}

    <div className="col-span-full mt-1 flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-2">
        <NarrationCheckbox
          label="Skip image descriptions"
          checked={skipSettings.skipsImages}
          setChecked={skipsImages => setSkipSettings({ ...skipSettings, skipsImages })}
        />
        <NarrationCheckbox
          label="Skip footnotes"
          checked={skipSettings.skipsFootnotes}
          setChecked={skipsFootnotes => setSkipSettings({ ...skipSettings, skipsFootnotes })}
        />
        <NarrationCheckbox label="Scroll along with the narration" checked={autoScroll} setChecked={setAutoScroll} />
      </div>
      <button
        type="button"
        className={classNames(
          "cursor-pointer rounded-full border-none py-[7px] [font-family:inherit] text-[12px] font-semibold transition-[background-color] duration-120 ease-out disabled:cursor-default disabled:opacity-45",
          // At the right, whether it fits beside the checkboxes or wraps onto a line of its own
          "ml-auto bg-primary-main px-4 py-[7px] text-always-white hover:not-disabled:bg-primary-dark",
        )}
        onClick={() => onApply(draft)}
        disabled={isEqual(draft, settings)}
      >
        Apply
      </button>
    </div>
  </div>;
};

export default NarrationSettingsPanel;
