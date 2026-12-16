import uniq from "lodash/uniq";
import { getRevisionMarkdown } from "@/server/editor/revisionMarkdown";
import type { PublicDocument, ReadingContext } from "@/server/reading/documents";
import { documentRevision, resolveDocument } from "@/server/reading/references";
import { loadLlmContextImages, MAX_LLM_CONTEXT_IMAGES, type LlmContextImage } from "@/server/languageModels/llmContextImages";
import { cheerioParse } from "@/server/utils/htmlUtil";

interface ThreadContext {
  contextMessage: string,
  contextImages: LlmContextImage[],
}

async function readSection(doc: PublicDocument, context: ReadingContext) {
  const revision = await documentRevision(doc, context);
  const markdown = revision && await getRevisionMarkdown(revision, context.db);
  if (markdown === null) throw new Error("The thread text is no longer available");
  return {markdown, imageUrls: getImageUrls(revision?.html ?? "")};
}

async function readThread(trigger: PublicDocument, context: ReadingContext) {
  const comments = [trigger];
  const seen = new Set([trigger.ref]);
  let parent = trigger.parentRef;
  while (parent && parent !== "unavailable") {
    if (seen.has(parent)) throw new Error("Cycle in comment thread");
    seen.add(parent);
    const comment = await resolveDocument(parent, context);
    if (!comment) break;
    comments.push(comment);
    parent = comment.parentRef;
  }
  return {comments: comments.reverse(), missingParent: !!parent};
}

export async function buildThreadContext(trigger: PublicDocument, context: ReadingContext): Promise<ThreadContext> {
  const post = trigger.postRef && await resolveDocument(trigger.postRef, context);
  if (!post) throw new Error("The post is no longer publicly visible");
  const {comments, missingParent} = await readThread(trigger, context);
  const [postSection, ...commentSections] = await Promise.all([post, ...comments].map(doc => readSection(doc, context)));

  const sectionImageUrls = [postSection.imageUrls, ...commentSections.map(({ imageUrls }) => imageUrls)];
  const imageUrls = uniq(sectionImageUrls.flat());
  const imageUrlsByPriority = uniq([...sectionImageUrls].reverse().flat());
  const includedImageUrls = new Set(imageUrlsByPriority.slice(0, MAX_LLM_CONTEXT_IMAGES));
  const contextImages = await loadLlmContextImages(imageUrls.filter((url) => includedImageUrls.has(url)));
  const imageCapNote = imageUrls.length > MAX_LLM_CONTEXT_IMAGES
    ? [`${contextImages.length} of the ${imageUrls.length} images in the post and thread are attached below.`]
    : [];

  const contextMessage = [
    `# Post: ${post.title}`,
    `By ${post.byline ?? "[Anonymous]"}, ${formatDate(post.postedAt)}. ${post.url}`,
    "",
    postSection.markdown,
    "",
    "# Thread",
    ...(missingParent ? ["## [comment not publicly visible]\n"] : []),
    ...comments.map((comment, index) => formatThreadComment(comment, commentSections[index].markdown, comment === trigger)),
    ...imageCapNote,
  ].join("\n");
  return { contextMessage, contextImages };
}

function formatThreadComment(comment: PublicDocument, markdown: string, isTrigger: boolean) {
  const score = comment.karma === null ? "" : `, ${comment.karma} karma`;
  const label = isTrigger ? ": the comment that mentioned you" : "";
  return `## ${comment.byline ?? "[Anonymous]"}, ${formatDate(comment.postedAt)}${score}${label}\n${markdown}\n`;
}

function getImageUrls(html: string): string[] {
  const $ = cheerioParse(html);
  return $("img").toArray()
    .flatMap((img) => $(img).attr("src") ?? [])
    .filter((src) => /^https?:\/\//i.test(src));
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
