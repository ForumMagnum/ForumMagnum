import { generateText, stepCountIs, type ContentPart, type ImagePart, type LanguageModel, type ModelMessage, type TextPart, type ToolSet } from "ai";
import { z } from "zod";
import LlmRuns from "@/server/collections/llmRuns/collection";
import LlmRunTranscriptEntries from "@/server/collections/llmRunTranscriptEntries/collection";
import type { LlmContextImage } from "@/server/languageModels/llmContextImages";

const MAX_MODEL_STEPS = 20;
/**
 * The SDK only takes another step after tools that our code runs. When a step
 * uses only tools the provider or Gateway runs (web search, web fetch), the
 * provider can hand the turn back before the model has written anything; we
 * then send the conversation back so the model continues.
 */
const MAX_CONTINUATIONS = 2;

const REASONING_PROVIDER_OPTIONS = {
  anthropic: { effort: "high", thinking: { type: "adaptive", display: "summarized" } },
  openai: { reasoningEffort: "high", reasoningSummary: "detailed" },
  google: { thinkingConfig: { thinkingLevel: "high", includeThoughts: true } },
  vertex: { thinkingConfig: { thinkingLevel: "high", includeThoughts: true } },
};

const toolErrorOutputSchema = z.looseObject({
  error: z.string(),
  message: z.string(),
});

const parallelSearchOutputSchema = z.looseObject({
  results: z.array(z.looseObject({
    url: z.string(),
    title: z.string().nullish(),
  })),
});

const browserbaseFetchOutputSchema = z.looseObject({
  content: z.union([z.string(), z.record(z.string(), z.unknown())]),
});

interface TranscriptEntryFields {
  type: DbLlmRunTranscriptEntry["type"],
  text: string | null,
  toolCallId: string | null,
  toolName: string | null,
  query: string | null,
  url: string | null,
  title: string | null,
  extra: Record<string, unknown> | null,
}

export async function generateLlmRunResponse(run: DbLlmRun, { model, contextMessage, contextImages, tools }: {
  model: LanguageModel,
  contextMessage: string,
  contextImages: LlmContextImage[],
  tools: ToolSet,
}): Promise<string> {
  const selector = { _id: run._id, status: "running", attemptCount: run.attemptCount };
  if (!await LlmRuns.rawUpdateOne(selector, { $set: { contextMessage, response: null } })) {
    throw new Error("The model run is no longer claimed by this attempt");
  }
  await saveTranscriptEntries(run, contextImages.map(({ sourceUrl, url }) => makeEntry("image", { text: sourceUrl, url })));
  const imageParts = contextImages.flatMap(({ sourceUrl, url, mediaType }): Array<TextPart | ImagePart> => [
    { type: "text", text: sourceUrl },
    { type: "image", image: new URL(url), mediaType },
  ]);
  const messages: ModelMessage[] = [{
    role: "user",
    content: [{ type: "text", text: contextMessage }, ...imageParts],
    providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
  }];
  const response = await generateWithContinuations(run, model, tools, messages, MAX_CONTINUATIONS);
  if (!await LlmRuns.rawUpdateOne(selector, { $set: { response } })) {
    throw new Error("The model run is no longer claimed by this attempt");
  }
  return response;
}

async function generateWithContinuations(run: DbLlmRun, model: LanguageModel, tools: ToolSet, messages: ModelMessage[], continuationsLeft: number): Promise<string> {
  const result = await generateText({
    model,
    system: run.systemPrompt,
    messages,
    tools,
    stopWhen: stepCountIs(MAX_MODEL_STEPS),
    providerOptions: REASONING_PROVIDER_OPTIONS,
    onStepFinish: (step) => saveTranscriptEntries(run, step.content.flatMap(toTranscriptEntries)),
  });
  if (result.finishReason === "length" || result.finishReason === "error"
    || result.finishReason === "content-filter"
    || (result.finishReason === "tool-calls" && result.steps.length >= MAX_MODEL_STEPS)) {
    throw new Error(`The model stopped before finishing its response (finish reason: ${result.finishReason})`);
  }
  if (result.text.trim() && result.finishReason === "stop") {
    return result.text;
  }
  if (continuationsLeft === 0) {
    throw new Error(`The model finished without writing a response (finish reason: ${result.finishReason})`);
  }
  const continuedMessages: ModelMessage[] = [...messages, ...result.response.messages, { role: "user", content: "Continue." }];
  return await generateWithContinuations(run, model, tools, continuedMessages, continuationsLeft - 1);
}

async function saveTranscriptEntries(run: DbLlmRun, entries: TranscriptEntryFields[]): Promise<void> {
  const firstIndex = await LlmRunTranscriptEntries.find({ llmRunId: run._id, attempt: run.attemptCount }).count();
  await Promise.all(entries.map((entry, offset) => LlmRunTranscriptEntries.rawInsert({
    ...entry,
    createdAt: new Date(),
    llmRunId: run._id,
    attempt: run.attemptCount,
    index: firstIndex + offset,
  })));
}

function toTranscriptEntries(part: ContentPart<ToolSet>): TranscriptEntryFields[] {
  switch (part.type) {
    case "reasoning":
    case "text":
      return [makeEntry(part.type, { text: part.text, extra: getExtra({ providerMetadata: part.providerMetadata }) })];
    case "source":
      return [getSourceEntry(part)];
    case "tool-call":
      return [getToolCallEntry(part.toolCallId, part.toolName, part.input, getExtra({ providerExecuted: part.providerExecuted, providerMetadata: part.providerMetadata }))];
    case "tool-result":
      return getToolResultEntries(part.toolCallId, part.toolName, part.output);
    case "tool-error":
      return [getToolErrorEntry(part.toolCallId, part.toolName, part.error)];
    default:
      return [];
  }
}

function getSourceEntry(part: Extract<ContentPart<ToolSet>, { type: "source" }>): TranscriptEntryFields {
  if (part.sourceType === "url") {
    return makeEntry("source", { url: part.url, title: part.title ?? null, extra: getExtra({ providerMetadata: part.providerMetadata }) });
  }
  return makeEntry("source", { title: part.title, extra: getExtra({ mediaType: part.mediaType, filename: part.filename, providerMetadata: part.providerMetadata }) });
}

function getToolCallEntry(toolCallId: string, toolName: string, input: unknown, callExtra: Record<string, unknown> | null): TranscriptEntryFields {
  const { query, objective, url, ...otherInput } = getObjectFields(input) ?? { input };
  return makeEntry("toolCall", {
    toolCallId,
    toolName,
    query: getString(query) ?? getString(objective),
    url: getString(url) ?? (toolName === "readLessWrong" ? getString(otherInput.ref) : null),
    extra: getExtra({ ...otherInput, ...callExtra }),
  });
}

function getToolResultEntries(toolCallId: string, toolName: string, output: unknown): TranscriptEntryFields[] {
  const toolFields = { toolCallId, toolName };
  const toolError = toolErrorOutputSchema.safeParse(output);
  if (toolError.success) {
    const { message, ...errorExtra } = toolError.data;
    return [makeEntry("toolError", { ...toolFields, text: message, extra: getExtra(errorExtra) })];
  }
  if (typeof output === "string") {
    return [makeEntry("toolResult", { ...toolFields, text: output })];
  }
  const searchResults = toolName === "parallel_search" ? parallelSearchOutputSchema.safeParse(output) : null;
  if (searchResults?.success) {
    const { results, ...searchExtra } = searchResults.data;
    return [
      makeEntry("toolResult", { ...toolFields, extra: getExtra(searchExtra) }),
      ...results.map(({ url, title, ...resultExtra }) => makeEntry("resultLink", { ...toolFields, url, title: title ?? null, extra: getExtra(resultExtra) })),
    ];
  }
  const fetchedPage = toolName === "browserbase_fetch" ? browserbaseFetchOutputSchema.safeParse(output) : null;
  if (fetchedPage?.success) {
    const { content, ...fetchExtra } = fetchedPage.data;
    if (typeof content === "string") {
      return [makeEntry("toolResult", { ...toolFields, text: content, extra: getExtra(fetchExtra) })];
    }
    return [makeEntry("toolResult", { ...toolFields, extra: getExtra({ ...fetchExtra, output: content }) })];
  }
  return [makeEntry("toolResult", { ...toolFields, extra: { output } })];
}

function makeEntry(type: DbLlmRunTranscriptEntry["type"], fields: Partial<Omit<TranscriptEntryFields, "type">>): TranscriptEntryFields {
  return { type, text: null, toolCallId: null, toolName: null, query: null, url: null, title: null, extra: null, ...fields };
}

function getExtra(fields: Record<string, unknown>): Record<string, unknown> | null {
  const definedFields = Object.entries(fields).filter(([, value]) => value !== undefined);
  return definedFields.length ? Object.fromEntries(definedFields) : null;
}

function getObjectFields(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : null;
}

function getString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function getToolErrorEntry(toolCallId: string, toolName: string, error: unknown): TranscriptEntryFields {
  const toolFields = { toolCallId, toolName };
  if (error instanceof Error) {
    return makeEntry("toolError", { ...toolFields, text: error.message });
  }
  if (typeof error === "string") {
    return makeEntry("toolError", { ...toolFields, text: error });
  }
  const { message, ...errorExtra } = getObjectFields(error) ?? { error };
  return makeEntry("toolError", { ...toolFields, text: getString(message) ?? JSON.stringify(error), extra: getExtra(errorExtra) });
}
