const SILENCE_SECONDS = 10;
const SAMPLE_RATE = 8000;
const CHANNEL_COUNT = 1;
const BYTES_PER_SAMPLE = 2;
const WAV_HEADER_BYTES = 44;
const WAV_FORMAT_CHUNK_BYTES = 16;
const WAV_FORMAT_PCM = 1;

function writeAscii(view: DataView, offset: number, text: string) {
  for (const [i, character] of [...text].entries()) {
    view.setUint8(offset + i, character.charCodeAt(0));
  }
}

/** A WAV file of 16-bit silence. Its samples are the zeros that the buffer starts out filled with. */
function createSilentWav(): Blob {
  const bytesPerFrame = CHANNEL_COUNT * BYTES_PER_SAMPLE;
  const dataBytes = SILENCE_SECONDS * SAMPLE_RATE * bytesPerFrame;
  const wav = new DataView(new ArrayBuffer(WAV_HEADER_BYTES + dataBytes));
  writeAscii(wav, 0, "RIFF");
  wav.setUint32(4, WAV_HEADER_BYTES - 8 + dataBytes, true);
  writeAscii(wav, 8, "WAVE");
  writeAscii(wav, 12, "fmt ");
  wav.setUint32(16, WAV_FORMAT_CHUNK_BYTES, true);
  wav.setUint16(20, WAV_FORMAT_PCM, true);
  wav.setUint16(22, CHANNEL_COUNT, true);
  wav.setUint32(24, SAMPLE_RATE, true);
  wav.setUint32(28, SAMPLE_RATE * bytesPerFrame, true);
  wav.setUint16(32, bytesPerFrame, true);
  wav.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  writeAscii(wav, 36, "data");
  wav.setUint32(40, dataBytes, true);
  return new Blob([wav], { type: "audio/wav" });
}

/**
 * Plays silence, over and over, until the function that it returns is called.
 *
 * This is for a player that plays one audio file after another, to keep it
 * going while the page is in the background on Android (the screen is off, or
 * another app is in front). When the only media element that's playing
 * reaches its end, Chrome takes down its media notification, and with it the
 * foreground service that kept Android from treating Chrome as an idle
 * background app. Chrome can't start that service again from the background,
 * and without it Android blocks Chrome's network access, so that the next
 * file never loads, and refuses it audio focus, so that Chrome pauses the
 * next file as soon as it starts. Silence that plays through the gap between
 * two files keeps the notification up.
 *
 * The silence is longer than five seconds because Chrome shows no
 * notification for media that's shorter.
 */
export function playSilence(): () => void {
  const silenceUrl = URL.createObjectURL(createSilentWav());
  const silence = new Audio(silenceUrl);
  silence.loop = true;
  // A browser that won't play it (because nothing was clicked, say) leaves
  // the player as it would be without it
  silence.play().catch(() => {});
  return () => {
    silence.pause();
    silence.removeAttribute("src");
    silence.load();
    URL.revokeObjectURL(silenceUrl);
  };
}
