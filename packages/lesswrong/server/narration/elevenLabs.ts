import { randomUUID } from "crypto";
import { z } from "zod";
import type { NarrationVoiceSettings } from "@/lib/narration/narrationTypes";

const ELEVENLABS_API_ORIGIN = "https://api.elevenlabs.io";
const NARRATION_OUTPUT_FORMAT = "mp3_44100_128";
export const NARRATION_AUDIO_CONTENT_TYPE = "audio/mpeg";

const modelsResponseSchema = z.array(z.object({
  model_id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  can_do_text_to_speech: z.boolean().nullish(),
}));

const alignmentSchema = z.object({
  characters: z.array(z.string()),
  character_start_times_seconds: z.array(z.number()),
  character_end_times_seconds: z.array(z.number()),
});

const speechWithTimestampsResponseSchema = z.object({
  audio_base64: z.string(),
  alignment: alignmentSchema,
});

const forcedAlignmentResponseSchema = z.object({
  characters: z.array(z.object({
    text: z.string(),
    start: z.number(),
    end: z.number(),
  })),
  words: z.array(z.object({
    text: z.string(),
    loss: z.number(),
  })),
});

export type ElevenLabsAlignment = z.infer<typeof alignmentSchema>;

export interface ElevenLabsModel {
  modelId: string
  name: string
  description: string|null
}

export interface AlignedWord {
  text: string
  /**
   * How badly the word matches what's heard where the alignment puts it:
   * about 1 for a word that's said there, and several times that for one that
   * isn't.
   */
  loss: number
}

export interface RecordingAlignment {
  alignment: ElevenLabsAlignment
  /** The text's words, in order, with an entry for each run of whitespace between them too, so that together they're the whole text */
  words: AlignedWord[]
}

export interface SynthesizedSpeech {
  audio: Buffer
  alignment: ElevenLabsAlignment
  requestId: string|null
  billedCharacters: number|null
}

function getElevenLabsApiKey(): string {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY is not set");
  }
  return apiKey;
}

interface ElevenLabsRequestBody {
  content: string|Blob
  contentType: string
}

function jsonRequestBody(body: Record<string, unknown>): ElevenLabsRequestBody {
  return { content: JSON.stringify(body), contentType: "application/json" };
}

/**
 * A form with the two fields that forced alignment takes. It's put together
 * here rather than by FormData, which sends a text field with its line breaks
 * changed to CRLF: the alignment that comes back is of the text as it was
 * received, and has to match the script's text character for character.
 */
function alignmentRequestBody(audio: ArrayBuffer, text: string): ElevenLabsRequestBody {
  const boundary = `narration-${randomUUID()}`;
  const content = new Blob([
    `--${boundary}\r\nContent-Disposition: form-data; name="text"\r\n\r\n`,
    text,
    `\r\n--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="recording.mp3"\r\n`,
    `Content-Type: ${NARRATION_AUDIO_CONTENT_TYPE}\r\n\r\n`,
    audio,
    `\r\n--${boundary}--\r\n`,
  ]);
  return { content, contentType: `multipart/form-data; boundary=${boundary}` };
}

async function elevenLabsRequest(path: string, requestBody?: ElevenLabsRequestBody): Promise<Response> {
  const response = await fetch(`${ELEVENLABS_API_ORIGIN}${path}`, {
    method: requestBody ? "POST" : "GET",
    headers: {
      "xi-api-key": getElevenLabsApiKey(),
      ...(requestBody ? { "Content-Type": requestBody.contentType } : {}),
    },
    body: requestBody?.content,
  });
  if (!response.ok) {
    throw new Error(`ElevenLabs request to ${path} failed with status ${response.status}: ${await response.text()}`);
  }
  return response;
}

export async function listElevenLabsSpeechModels(): Promise<ElevenLabsModel[]> {
  const response = await elevenLabsRequest("/v1/models");
  const models = modelsResponseSchema.parse(await response.json());
  return models
    .filter(model => model.can_do_text_to_speech)
    .map(model => ({
      modelId: model.model_id,
      name: model.name,
      description: model.description ?? null,
    }));
}

function parseIntegerHeader(response: Response, headerName: string): number|null {
  const value = parseInt(response.headers.get(headerName) ?? "");
  return Number.isNaN(value) ? null : value;
}

/**
 * Generates speech for `text`, with the time at which each of its characters
 * is spoken. `previousText` and `nextText` are what's read before and after
 * it; they aren't spoken, but let the model continue the intonation across
 * separately generated pieces.
 */
export async function synthesizeSpeechWithTimestamps({ text, previousText, nextText, settings }: {
  text: string
  previousText: string|null
  nextText: string|null
  settings: NarrationVoiceSettings
}): Promise<SynthesizedSpeech> {
  const response = await elevenLabsRequest(
    `/v1/text-to-speech/${encodeURIComponent(settings.voiceId)}/with-timestamps?output_format=${NARRATION_OUTPUT_FORMAT}`,
    jsonRequestBody({
      text,
      model_id: settings.modelId,
      voice_settings: {
        stability: settings.stability,
        similarity_boost: settings.similarityBoost,
        style: settings.style,
        speed: settings.speed,
      },
      ...(previousText ? { previous_text: previousText } : {}),
      ...(nextText ? { next_text: nextText } : {}),
    }),
  );
  const { audio_base64, alignment } = speechWithTimestampsResponseSchema.parse(await response.json());
  return {
    audio: Buffer.from(audio_base64, "base64"),
    alignment,
    requestId: response.headers.get("request-id"),
    billedCharacters: parseIntegerHeader(response, "character-cost"),
  };
}

/**
 * Finds when each character of `text` is said in a recording of someone
 * reading it aloud. Every character is given a time, in order, whether or
 * not the recording has it. Text that the reader didn't say is squeezed into
 * the pause between what they said before and after it (or given no time at
 * all), and what they said that isn't in the text is passed over, as part of
 * the time given to the text next to it. Neither moves the rest, but a long
 * stretch of text that wasn't said can be given the time of something else
 * that was, at a pace that it could have been said at. Each word's loss says
 * whether it's really there.
 *
 * What comes back can also be for only the beginning of the text: it stops
 * where the recording ends, if there's text left over that doesn't fit, and
 * it has been seen to stop sooner, partway through a recording.
 */
export async function alignRecordingWithText({ audio, text }: {
  audio: ArrayBuffer
  text: string
}): Promise<RecordingAlignment> {
  const response = await elevenLabsRequest("/v1/forced-alignment", alignmentRequestBody(audio, text));
  const { characters, words } = forcedAlignmentResponseSchema.parse(await response.json());
  return {
    alignment: {
      characters: characters.map(character => character.text),
      character_start_times_seconds: characters.map(character => character.start),
      character_end_times_seconds: characters.map(character => character.end),
    },
    words,
  };
}
