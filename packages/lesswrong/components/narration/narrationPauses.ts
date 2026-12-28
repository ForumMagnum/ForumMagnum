import sortBy from "lodash/sortBy";

/** Enough to tell speech from silence, and a small fraction of the memory that the audio would take at its own rate */
const SAMPLE_RATE = 8000;
const FRAME_MS = 10;
const SAMPLES_PER_FRAME = SAMPLE_RATE * FRAME_MS / 1000;
/** How loud speech is, for comparison, is taken to be how loud the audio is at this point in the range from its quietest to its loudest */
const SPEECH_LOUDNESS_QUANTILE = 0.9;
/** What's quieter than this fraction of how loud speech is, is silence. (The narration voices' silence is quieter by another factor of a hundred.) */
const SILENCE_FRACTION = 0.05;
/** Longer than the silences inside words, and shorter than the ones between blocks, which are 350ms or more */
const MIN_PAUSE_MS = 200;

/** A silence in a segment's audio */
export interface NarrationPause {
  startMs: number
  endMs: number
}

function getLoudness(samples: Float32Array): number {
  return Math.sqrt(samples.reduce((total, sample) => total + (sample * sample), 0) / samples.length);
}

function findPausesInSamples(samples: Float32Array): NarrationPause[] {
  const frameCount = Math.floor(samples.length / SAMPLES_PER_FRAME);
  const loudnesses = Array.from({ length: frameCount }, (_, i) =>
    getLoudness(samples.subarray(i * SAMPLES_PER_FRAME, (i + 1) * SAMPLES_PER_FRAME))
  );
  const speechLoudness = sortBy(loudnesses).at(Math.floor(frameCount * SPEECH_LOUDNESS_QUANTILE)) ?? 0;
  const loudFrames = loudnesses.flatMap((loudness, i) => loudness >= speechLoudness * SILENCE_FRACTION ? [i] : []);
  return [...loudFrames, frameCount]
    .map((loudFrame, i) => ({ startMs: i > 0 ? (loudFrames[i - 1] + 1) * FRAME_MS : 0, endMs: loudFrame * FRAME_MS }))
    .filter(({ startMs, endMs }) => endMs - startMs >= MIN_PAUSE_MS);
}

/** Finds the pauses in an audio file, by downloading and decoding all of it */
export async function findPauses(audioUrl: string): Promise<NarrationPause[]> {
  const response = await fetch(audioUrl);
  if (!response.ok) {
    throw new Error(`Fetching ${audioUrl} failed with status ${response.status}`);
  }
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const audio = await decoder.decodeAudioData(await response.arrayBuffer());
  return findPausesInSamples(audio.getChannelData(0));
}
