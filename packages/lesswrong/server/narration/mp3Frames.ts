import sumBy from "lodash/sumBy";
import uniq from "lodash/uniq";

const ID3_HEADER_BYTES = 10;
const FRAME_HEADER_BYTES = 4;
const FRAME_CHECKSUM_BYTES = 2;
const FILE_HEADER_TAG_BYTES = 4;
const MPEG_VERSION_1 = 3;
const LAYER_3 = 1;
const SINGLE_CHANNEL = 3;

/** Indexed by the frame header's bitrate field. Zero means the field's value isn't one that's used here. */
const MPEG1_KILOBITS_PER_SECOND = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const MPEG2_KILOBITS_PER_SECOND = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
/** Indexed by the frame header's version field, and then by its sample rate field */
const SAMPLES_PER_SECOND: Partial<Record<number, number[]>> = {
  0: [11025, 12000, 8000],
  2: [22050, 24000, 16000],
  3: [44100, 48000, 32000],
};
/** What an encoder puts in a file's first frame to mark it as a header for the file, when the bitrate varies and when it doesn't */
const FILE_HEADER_TAGS = ["Xing", "Info"];

interface Mp3Frame {
  /** The whole frame, as a view of the file it's in */
  data: Buffer
  durationSeconds: number
  /** The version, bitrate, sample rate and channels that the frame is encoded with */
  encoding: string
  /**
   * Whether the frame has the tag that marks a file's header where a header
   * has it. A file's first frame that does is its header rather than part of
   * its audio: a silent frame in which the encoder records how many frames
   * follow it, which is only right for the file that it was written for. In
   * any other frame, it's audio data that happens to have those bytes.
   */
  hasFileHeaderTag: boolean
}

export interface ConcatenatedMp3 {
  audio: Buffer
  durationMs: number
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

/** How long the side information that follows a frame's header (and checksum) is */
function getSideInfoByteLength(isVersion1: boolean, isSingleChannel: boolean): number {
  if (isVersion1) {
    return isSingleChannel ? 17 : 32;
  }
  return isSingleChannel ? 9 : 17;
}

/** Reads the MPEG layer 3 audio frame that starts at `offset`. Null if that isn't the start of one, or the file ends partway through it. */
function readFrame(audio: Buffer, offset: number): Mp3Frame|null {
  if (offset + FRAME_HEADER_BYTES > audio.length || audio[offset] !== 0xff || (audio[offset + 1] & 0xe0) !== 0xe0) {
    return null;
  }
  const version = (audio[offset + 1] >> 3) & 0x3;
  const layer = (audio[offset + 1] >> 1) & 0x3;
  const hasChecksum = (audio[offset + 1] & 0x1) === 0;
  const bitrateIndex = audio[offset + 2] >> 4;
  const sampleRateIndex = (audio[offset + 2] >> 2) & 0x3;
  const padding = (audio[offset + 2] >> 1) & 0x1;
  const channelMode = audio[offset + 3] >> 6;

  const isVersion1 = version === MPEG_VERSION_1;
  const kilobitsPerSecond = (isVersion1 ? MPEG1_KILOBITS_PER_SECOND : MPEG2_KILOBITS_PER_SECOND)[bitrateIndex];
  const samplesPerSecond = SAMPLES_PER_SECOND[version]?.[sampleRateIndex];
  if (layer !== LAYER_3 || !kilobitsPerSecond || !samplesPerSecond) {
    return null;
  }
  const samplesPerFrame = isVersion1 ? 1152 : 576;
  const byteLength = Math.floor((samplesPerFrame / 8) * kilobitsPerSecond * 1000 / samplesPerSecond) + padding;
  if (offset + byteLength > audio.length) {
    return null;
  }
  const data = audio.subarray(offset, offset + byteLength);
  const fileHeaderTagOffset = FRAME_HEADER_BYTES
    + (hasChecksum ? FRAME_CHECKSUM_BYTES : 0)
    + getSideInfoByteLength(isVersion1, channelMode === SINGLE_CHANNEL);
  const fileHeaderTag = data.toString("latin1", fileHeaderTagOffset, fileHeaderTagOffset + FILE_HEADER_TAG_BYTES);
  return {
    data,
    durationSeconds: samplesPerFrame / samplesPerSecond,
    encoding: `MPEG version field ${version}, ${kilobitsPerSecond}kbps, ${samplesPerSecond}Hz, channel mode ${channelMode}`,
    hasFileHeaderTag: FILE_HEADER_TAGS.includes(fileHeaderTag),
  };
}

/**
 * The frames of an MP3 file, in order, leaving out whatever else is in it
 * (its ID3 tag, for one). Throws if it has none, which means it isn't an MP3.
 */
function readMp3Frames(audio: Buffer): Mp3Frame[] {
  const frames: Mp3Frame[] = [];
  let offset = getId3TagByteLength(audio);
  while (offset + FRAME_HEADER_BYTES <= audio.length) {
    const frame = readFrame(audio, offset);
    if (frame) {
      frames.push(frame);
      offset += frame.data.length;
    } else {
      offset++;
    }
  }
  if (frames.length === 0) {
    throw new Error("The audio isn't an MP3: it has no MPEG layer 3 frames");
  }
  return frames;
}

/** The frames of an MP3 file that are its audio: all of them but its header frame, if it starts with one */
function readMp3AudioFrames(audio: Buffer): Mp3Frame[] {
  const frames = readMp3Frames(audio);
  return frames[0].hasFileHeaderTag ? frames.slice(1) : frames;
}

function getFramesDurationMs(frames: Mp3Frame[]): number {
  return Math.round(sumBy(frames, frame => frame.durationSeconds) * 1000);
}

/**
 * How long an MP3 file plays for, found by adding up its frames (which is the
 * only way that's right for a file whose bitrate varies). Throws if it has no
 * frames, which means it isn't an MP3.
 */
export function getMp3DurationMs(audio: Buffer): number {
  return getFramesDurationMs(readMp3Frames(audio));
}

/**
 * Joins MP3 files into one that plays them one after another, without
 * decoding them: the result is their audio frames, in order. Each file's ID3
 * tag is left out, and so is its header frame, which says how long that file
 * alone is. The result has no header of its own, so the files have to be
 * encoded alike, at a constant bitrate: its length is then its size divided
 * by the bitrate, which is what a player takes it to be. Throws if they
 * aren't encoded alike.
 *
 * A frame can use space left over in the frames before it, but an encoder
 * starts a file without any, so a file's first frame doesn't depend on what
 * the result has before it.
 */
export function concatenateMp3s(files: Buffer[]): ConcatenatedMp3 {
  const audioFrames = files.flatMap(readMp3AudioFrames);
  const encodings = uniq(audioFrames.map(frame => frame.encoding));
  if (encodings.length !== 1) {
    throw new Error(`MP3 files have to be encoded alike to be joined, and these have frames that are: ${encodings.join("; ")}`);
  }
  return {
    audio: Buffer.concat(audioFrames.map(frame => frame.data)),
    durationMs: getFramesDurationMs(audioFrames),
  };
}
