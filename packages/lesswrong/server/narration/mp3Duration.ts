const ID3_HEADER_BYTES = 10;
const FRAME_HEADER_BYTES = 4;
const MPEG_VERSION_1 = 3;
const LAYER_3 = 1;

/** Indexed by the frame header's bitrate field. Zero means the field's value isn't one that's used here. */
const MPEG1_KILOBITS_PER_SECOND = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const MPEG2_KILOBITS_PER_SECOND = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
/** Indexed by the frame header's version field, and then by its sample rate field */
const SAMPLES_PER_SECOND: Partial<Record<number, number[]>> = {
  0: [11025, 12000, 8000],
  2: [22050, 24000, 16000],
  3: [44100, 48000, 32000],
};

interface Mp3Frame {
  byteLength: number
  durationSeconds: number
}

/** The size of the ID3v2 tag that a file starts with, if it has one. Its length is stored seven bits to a byte. */
function getId3TagByteLength(audio: Buffer): number {
  if (audio.length < ID3_HEADER_BYTES || audio.toString("latin1", 0, 3) !== "ID3") {
    return 0;
  }
  const hasFooter = (audio[5] & 0x10) !== 0;
  const bodyLength = (audio[6] << 21) | (audio[7] << 14) | (audio[8] << 7) | audio[9];
  return ID3_HEADER_BYTES + bodyLength + (hasFooter ? ID3_HEADER_BYTES : 0);
}

/** Reads the header of the MPEG layer 3 audio frame that starts at `offset`. Null if that isn't the start of one. */
function readFrame(audio: Buffer, offset: number): Mp3Frame|null {
  if (offset + FRAME_HEADER_BYTES > audio.length || audio[offset] !== 0xff || (audio[offset + 1] & 0xe0) !== 0xe0) {
    return null;
  }
  const version = (audio[offset + 1] >> 3) & 0x3;
  const layer = (audio[offset + 1] >> 1) & 0x3;
  const bitrateIndex = audio[offset + 2] >> 4;
  const sampleRateIndex = (audio[offset + 2] >> 2) & 0x3;
  const padding = (audio[offset + 2] >> 1) & 0x1;

  const isVersion1 = version === MPEG_VERSION_1;
  const kilobitsPerSecond = (isVersion1 ? MPEG1_KILOBITS_PER_SECOND : MPEG2_KILOBITS_PER_SECOND)[bitrateIndex];
  const samplesPerSecond = SAMPLES_PER_SECOND[version]?.[sampleRateIndex];
  if (layer !== LAYER_3 || !kilobitsPerSecond || !samplesPerSecond) {
    return null;
  }
  const samplesPerFrame = isVersion1 ? 1152 : 576;
  return {
    byteLength: Math.floor((samplesPerFrame / 8) * kilobitsPerSecond * 1000 / samplesPerSecond) + padding,
    durationSeconds: samplesPerFrame / samplesPerSecond,
  };
}

/**
 * How long an MP3 file plays for, found by adding up its frames (which is the
 * only way that's right for a file whose bitrate varies). Throws if it has no
 * frames, which means it isn't an MP3.
 */
export function getMp3DurationMs(audio: Buffer): number {
  let offset = getId3TagByteLength(audio);
  let durationSeconds = 0;
  let frameCount = 0;
  while (offset + FRAME_HEADER_BYTES <= audio.length) {
    const frame = readFrame(audio, offset);
    if (frame) {
      durationSeconds += frame.durationSeconds;
      frameCount++;
      offset += frame.byteLength;
    } else {
      offset++;
    }
  }
  if (frameCount === 0) {
    throw new Error("The audio isn't an MP3: it has no MPEG layer 3 frames");
  }
  return Math.round(durationSeconds * 1000);
}
