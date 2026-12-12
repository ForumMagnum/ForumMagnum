import { generateText } from "ai";
import uniqBy from "lodash/uniqBy";
import type { Response } from "undici";
import { z } from "zod";
import { cloudinaryCloudName } from "@/lib/instanceSettings";
import { captureException } from "@/lib/sentryWrapper";
import { executePromiseQueue } from "@/lib/utils/asyncUtils";
import NarrationImageDescriptions from "@/server/collections/narrationImageDescriptions/collection";
import { isImageHostExemptFromMirroring } from "@/server/scripts/convertImagesToCloudinary";
import { fetchPublicUrl } from "@/server/utils/fetchPublicUrl";
import { NARRATION_READING_MODEL } from "./llmReadings";

/**
 * Descriptions are stored and reused, so this must be increased whenever the
 * description that would be written for an image changes: when the prompt, the
 * lengths that go into it, or the model changes. Scripts that were built with
 * the old descriptions are only replaced if NARRATION_PREPROCESSOR_VERSION is
 * increased as well.
 */
const IMAGE_DESCRIPTION_PROMPT_VERSION = 1;

/** How long a description should be, other than when it's reading out text that's in the image */
const IMAGE_DESCRIPTION_TARGET_WORDS = 60;
/** How long the reading of an image of text can be. Text that doesn't fit is partly summarized. */
const IMAGE_TRANSCRIPTION_MAX_WORDS = 150;

/** Images are scaled down to fit within a square of this many pixels before the model sees them */
const IMAGE_MAX_DIMENSION = 1568;
/**
 * An image that's bigger than this isn't downloaded. The scaled-down images
 * that Cloudinary sends are far smaller, so this is for the images on other
 * hosts, which arrive as their authors uploaded them.
 */
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_DOWNLOAD_TIMEOUT_MS = 30_000;
const CONCURRENT_DESCRIPTIONS = 8;

const CLOUDINARY_UPLOAD_URL_PREFIX = `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/`;
/**
 * Scales the image down, takes the first frame if it's animated, and converts
 * formats that the model doesn't accept. (Cloudinary's automatic format is
 * PNG, JPEG or GIF when the request doesn't say that it accepts anything
 * newer. In particular, this is what turns an SVG into a PNG.)
 */
const CLOUDINARY_TRANSFORMATION = `c_limit,w_${IMAGE_MAX_DIMENSION},h_${IMAGE_MAX_DIMENSION},pg_1,f_auto`;

const describableMediaTypes = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

const IMAGE_DESCRIPTION_SYSTEM_PROMPT = `You write what a narrator says about an image when reading a blog post aloud. Listeners can't see the image, so what you write stands in for it.

You'll be given the image, and JSON with:
- "postTitle": the title of the post
- "precedingText": the text just before the image
- "followingText": the text just after the image, which is often its caption
- "altText": the image's alt text, which is often empty

The text before and after the image is read aloud as well, and a caption is heard right after your description, so don't repeat what they say.

Alt text is sometimes a good description written by the post's author. If it matches what you see and suits being read aloud, you can use it, as it is or as a starting point. More often it's a file name, a placeholder such as "image", or something else that's no use to a listener; ignore it then.

First decide what kind of image it is, then write the reading for that kind:

- "text": a screenshot of text, such as a tweet, a chat message, or an excerpt of a document. Say what it is in a few words ("A tweet from Jane Doe:"), then read its text word for word. Leave out interface clutter: like and view counts, timestamps, buttons, handles. The reading can be up to about ${IMAGE_TRANSCRIPTION_MAX_WORDS} words long. If the text doesn't fit in that, read the part that matters most for the post word for word, and say what the rest is in a sentence or two.
- "table": an image of a table. Say what the table shows, then go through it the way a person would read it aloud: in sentences, naming what each value is. If it has more than about eight rows, don't read every cell: say what's being compared and give the entries that matter for the post.
- "chart": a plot of data. Say what kind of chart it is and what the axes and series are, then what it shows: the main trend or comparison, with the key numbers. Prefer numbers that are written on the chart to ones you'd have to estimate from an axis, and don't list every point.
- "diagram": a drawing of how things relate (flowchart, architecture, schematic). Name the parts and say how they connect, in an order a listener can follow.
- "photo": a photograph, illustration or other picture. One or two sentences on what it shows, concentrating on what matters for the post. Don't identify real people from how they look; you can name someone if the surrounding text or visible text does.
- "meme": a meme or comic. Describe the format briefly and read its text so that the joke comes across.
- "decorative": a divider, logo, icon or other image that a listener wouldn't miss. Give an empty reading. Memes, comics and illustrations aren't decorative, even when they're only there for fun: describe them.

Begin the reading with a short label so listeners know this is a description of an image rather than the author's words, such as "Image:", "Chart:", or "A screenshot of a tweet:". Write plain words for speaking: no markdown, no lists, and spell out symbols. Outside of reading text word for word, keep it to about ${IMAGE_DESCRIPTION_TARGET_WORDS} words.

Reply with the kind on a line by itself, then the reading on the lines after it, and nothing else. For a decorative image, reply with only the word decorative.`;

const imageKindSchema = z.enum(["text", "table", "chart", "diagram", "photo", "meme", "decorative"]);

export interface ImageToDescribe {
  /** The image's `src` in the post's HTML */
  imageUrl: string
  altText: string
  precedingText: string
  followingText: string
}

interface DownloadedImage {
  bytes: Uint8Array
  mediaType: string
}

interface ImageDescription {
  kind: z.infer<typeof imageKindSchema>
  reading: string
}

/**
 * Descriptions are stored by image URL, so an image is only described once
 * its URL is the one it will keep. An image that a post refers to on someone
 * else's server gets mirrored to ours after the post is saved, which rewrites
 * the post (as a new revision) to use the mirror's URL. Until that has
 * happened the image has no description; the script that gets built for the
 * rewritten revision is the one that describes it.
 */
function hasPermanentUrl(imageUrl: string): boolean {
  return URL.canParse(imageUrl) && isImageHostExemptFromMirroring(new URL(imageUrl).hostname);
}

function getDownloadUrl(imageUrl: string): string {
  if (!imageUrl.startsWith(CLOUDINARY_UPLOAD_URL_PREFIX)) {
    return imageUrl;
  }
  return `${CLOUDINARY_UPLOAD_URL_PREFIX}${CLOUDINARY_TRANSFORMATION}/${imageUrl.slice(CLOUDINARY_UPLOAD_URL_PREFIX.length)}`;
}

function getTooBigError(imageUrl: string): Error {
  return new Error(`Image ${imageUrl} is bigger than ${IMAGE_MAX_BYTES} bytes, which is too big to describe`);
}

/**
 * Reads the image out of a response, giving up as soon as it turns out to be
 * bigger than IMAGE_MAX_BYTES. The size that the server declares is checked
 * first, but the server doesn't have to declare one, or keep to it, so the
 * bytes are counted as they arrive as well.
 */
async function readImageBytes(response: Response, imageUrl: string): Promise<Uint8Array> {
  if (Number(response.headers.get("content-length")) > IMAGE_MAX_BYTES) {
    await response.body?.cancel();
    throw getTooBigError(imageUrl);
  }
  if (!response.body) {
    throw new Error(`Fetching image ${imageUrl} got a response with no body`);
  }

  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;
  // Leaving the loop by throwing cancels the rest of the download
  for await (const chunk of response.body) {
    receivedBytes += chunk.byteLength;
    if (receivedBytes > IMAGE_MAX_BYTES) {
      throw getTooBigError(imageUrl);
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Returns null for an image that doesn't exist. Readers of the post don't see
 * that image either, so it's left out of the narration rather than treated as
 * a failure.
 *
 * The URL was written by the post's author. Its host is one of ours (see
 * hasPermanentUrl), but what's at the URL can still redirect anywhere, so
 * this only connects to public servers, and limits how much it downloads.
 */
async function downloadImage(imageUrl: string): Promise<DownloadedImage|null> {
  const response = await fetchPublicUrl(getDownloadUrl(imageUrl), { signal: AbortSignal.timeout(IMAGE_DOWNLOAD_TIMEOUT_MS) });
  const mediaType = response.headers.get("content-type")?.split(";")[0].trim() ?? "";
  if (response.ok && describableMediaTypes.has(mediaType)) {
    return { bytes: await readImageBytes(response, imageUrl), mediaType };
  }

  await response.body?.cancel();
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Fetching image ${imageUrl} failed with status ${response.status}`);
  }
  throw new Error(`Image ${imageUrl} has media type "${mediaType}", which can't be described`);
}

/**
 * An image, or null if there's none to describe: it doesn't exist, or it
 * can't be fetched, because the server refuses it or doesn't answer, or what
 * it sends is too big or isn't a kind of image that the model takes. A
 * failure to fetch one is reported, since it may be our doing.
 */
async function downloadImageIfPossible(imageUrl: string): Promise<DownloadedImage|null> {
  try {
    return await downloadImage(imageUrl);
  } catch (error) {
    captureException(error);
    return null;
  }
}

/**
 * The reply is plain text rather than JSON because a description is one long
 * string, and when the model wrote that as the last value in a JSON object,
 * about one description in thirty ended with a stray quote mark or brace.
 *
 * Null if the reply isn't a description. The empty reply of a request that
 * the API refused is one that isn't.
 */
function parseDescriptionReply(reply: string): ImageDescription|null {
  const [firstLine, ...readingLines] = reply.trim().split("\n");
  const kind = imageKindSchema.safeParse(firstLine.trim());
  return kind.success ? { kind: kind.data, reading: readingLines.join("\n").trim() } : null;
}

/**
 * Asks the model to describe an image. Null if it doesn't: it refuses, or
 * what it writes isn't in the form that it was asked for. That's reported
 * here, and what to do about it is left to the caller.
 *
 * If the request itself fails (the service is down, or we've sent it too many
 * requests), this throws, which fails the script that the description is for.
 * The script is built when it's next asked for. Going without the description
 * instead would leave a script without its images for good, whenever the
 * service was having trouble as it was built.
 */
async function requestDescription(downloadedImage: DownloadedImage, image: ImageToDescribe, postTitle: string): Promise<ImageDescription|null> {
  const { imageUrl, altText, precedingText, followingText } = image;
  const result = await generateText({
    model: NARRATION_READING_MODEL,
    system: IMAGE_DESCRIPTION_SYSTEM_PROMPT,
    messages: [{
      role: "user",
      content: [
        { type: "text", text: JSON.stringify({ postTitle, precedingText, followingText, altText }) },
        { type: "image", image: downloadedImage.bytes, mediaType: downloadedImage.mediaType },
      ],
    }],
    maxOutputTokens: 4000,
  });
  const description = parseDescriptionReply(result.text);
  if (!description) {
    captureException(new Error(`The model gave no description of image ${imageUrl}. It finished with "${result.finishReason}", having written: ${result.text.slice(0, 500)}`));
  }
  return description;
}

/**
 * Writes an image's description and stores it. Returns the description's
 * reading, which is empty for an image that goes undescribed: one that can't
 * be fetched, or that the model won't describe. A post is narrated without an
 * image like that, rather than not narrated at all.
 *
 * What the model won't describe can be the text that's sent along with an
 * image, rather than the image: the API has refused a harmless photograph
 * because the caption after it was a string of base64. So an image that gets
 * no description is tried once more without the text around it.
 */
async function describeAndStoreImage(image: ImageToDescribe, postTitle: string): Promise<string> {
  const { imageUrl } = image;
  const downloadedImage = await downloadImageIfPossible(imageUrl);
  if (!downloadedImage) {
    return "";
  }
  const description = await requestDescription(downloadedImage, image, postTitle)
    ?? await requestDescription(downloadedImage, { ...image, precedingText: "", followingText: "" }, postTitle);
  if (!description) {
    return "";
  }

  const { kind, reading } = description;
  // An upsert, because the same image can be described by two requests at once
  await NarrationImageDescriptions.rawUpdateOne(
    { imageUrl, promptVersion: IMAGE_DESCRIPTION_PROMPT_VERSION },
    { $set: { kind, reading } },
    { upsert: true },
  );
  return reading;
}

/**
 * Gets what a narrator should say for each of the images in a post, writing
 * descriptions for the ones that haven't been described before. A reading is
 * empty if the image isn't narrated: because it's decorative, because it
 * doesn't have its permanent URL yet, or because it couldn't be described
 * (see describeAndStoreImage).
 */
export async function describeImages(images: ImageToDescribe[], postTitle: string): Promise<string[]> {
  const describableImages = uniqBy(images.filter(image => hasPermanentUrl(image.imageUrl)), image => image.imageUrl);
  const storedDescriptions = await NarrationImageDescriptions.find({
    imageUrl: { $in: describableImages.map(image => image.imageUrl) },
    promptVersion: IMAGE_DESCRIPTION_PROMPT_VERSION,
  }).fetch();
  const storedReadingsByUrl = new Map(storedDescriptions.map(description => [description.imageUrl, description.reading]));

  const newImages = describableImages.filter(image => !storedReadingsByUrl.has(image.imageUrl));
  const newReadings = await executePromiseQueue(
    newImages.map(image => () => describeAndStoreImage(image, postTitle)),
    CONCURRENT_DESCRIPTIONS,
  );
  const newReadingsByUrl = new Map(newImages.map((image, i) => [image.imageUrl, newReadings[i]]));

  return images.map(image => storedReadingsByUrl.get(image.imageUrl) ?? newReadingsByUrl.get(image.imageUrl) ?? "");
}
