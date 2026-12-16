import React, { useEffect, useState } from 'react';
import ForumIcon from '@/components/common/ForumIcon';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { isNarrationInProgress, useNarrationPlayback } from '@/components/narration/useNarrationPlayback';
import { formatNarrationPlaybackRate, narrationPlaybackRates, useNarrationPlaybackRate } from '@/components/narration/useNarrationPlaybackRate';
import { DEFAULT_NARRATION_MODEL_ID, FINLEY_VOICE_ID } from '@/lib/narration/narrationTypes';

const voice = {
  postVoiceId: FINLEY_VOICE_ID,
  commentVoiceId: FINLEY_VOICE_ID,
  modelId: DEFAULT_NARRATION_MODEL_ID,
};

const styles = defineStyles('ModerationPostAudio', (theme: ThemeType) => ({
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '0 12px 0 4px',
    borderBottom: theme.palette.border.normal,
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 12,
    color: theme.palette.grey[700],
    fontVariantNumeric: 'tabular-nums',
    '& button, & select': {
      background: 'transparent',
      color: 'inherit',
      height: 40,
      cursor: 'pointer',
    },
    '& button': { width: 40, display: 'grid', placeItems: 'center', color: theme.palette.primary.dark },
    '& svg': { width: 20, height: 20 },
    '& select': { border: 'none', fontSize: 12, fontWeight: 500 },
    '& input': { flex: 1, minWidth: 0, height: 4, cursor: 'pointer', accentColor: theme.palette.primary.main },
    '& [role=status]': { flex: 1 },
  },
}));

const time = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

const ModerationPostAudio = ({ postId }: { postId: string }) => {
  const classes = useStyles(styles);
  const { playbackRate, setPlaybackRate } = useNarrationPlaybackRate();
  const playback = useNarrationPlayback({
    postId, postHasBody: true, postOnly: true, settings: voice, recording: null, autoScroll: false, playbackRate,
  });
  const { play, phase, positionMs, durationMs } = playback;
  const [scrub, setScrub] = useState<number|null>(null);
  const playing = isNarrationInProgress(phase);
  const action = playing ? 'Pause' : 'Play';
  useEffect(() => {
    if (phase === 'idle') play();
  }, [phase, play]);

  const commit = () => {
    if (scrub !== null) playback.seekTo(scrub);
    setScrub(null);
  };
  return <div className={classes.row} role="region" aria-label="Article playback">
    <audio ref={playback.audioRef} {...playback.audioEventHandlers} />
    <button type="button" aria-label={action} onClick={playing ? playback.pause : play}>
      <ForumIcon icon={action} />
    </button>
    {playback.errorMessage || playback.statusMessage
      ? <span role="status">{playback.errorMessage ? 'Audio unavailable. Tap play to retry.' : playback.statusMessage}</span>
      : <>
        <span>{time(scrub ?? positionMs)}</span>
        <input type="range" aria-label="Article position" min={0} max={durationMs ?? 0} value={scrub ?? positionMs}
          disabled={!durationMs} onChange={event => setScrub(Number(event.target.value))}
          onPointerUp={commit} onKeyUp={commit} onBlur={commit} />
        <span>{durationMs ? time(durationMs) : '–:––'}</span>
      </>}
    <select aria-label="Playback speed" value={playbackRate} onChange={event => setPlaybackRate(Number(event.target.value))}>
      {narrationPlaybackRates.map(rate => <option key={rate} value={rate}>{formatNarrationPlaybackRate(rate)}</option>)}
    </select>
  </div>;
};

export default ModerationPostAudio;
