import sortBy from "lodash/sortBy";
import sumBy from "lodash/sumBy";
import { VoyageAIError, VoyageAITimeoutError } from "voyageai";
import { contentEmbeddingDimensions, contentEmbeddingModel } from "@/lib/collections/contentEmbeddingChunks/newSchema";
import { getVoyageClient } from "./client";

// A token is at least one byte, so these can't go over Voyage's limits of 32,000 tokens per input and 120,000 per request
const maxInputBytes = 32_000;
const maxRequestBytes = 120_000;

type InputType = "query" | "document";

const requestOptions: Record<InputType, {timeoutInSeconds: number, maxRetries: number}> = {
  query: {timeoutInSeconds: 5, maxRetries: 0},
  document: {timeoutInSeconds: 60, maxRetries: 3},
};

export interface EmbeddingInput {
  context: string[]
  parts: string[]
}

interface EmbeddingResult {
  vectors: number[][][]
  tokens: number
}

/** Whether an error means that Voyage can't be used at all right now, rather than that it rejected this document */
export function isVoyageUnavailable(error: unknown): boolean {
  if (error instanceof VoyageAITimeoutError) return true;
  return error instanceof VoyageAIError && error.statusCode !== 400 && error.statusCode !== 422;
}

function inInputOrder<T extends {index?: number}>(items: T[] | undefined, count: number): T[] {
  if (items?.length !== count) throw new Error("Unexpected Voyage result count");
  return sortBy(items, ({index}) => index);
}

async function requestEmbeddings(inputs: string[][], inputType: InputType): Promise<EmbeddingResult> {
  const client = getVoyageClient();
  if (!client) throw new VoyageAIError({message: "Voyage client is not configured"});
  const {rawResponse: result} = await client.contextualizedEmbed({
    inputs, inputType, model: contentEmbeddingModel, outputDimension: contentEmbeddingDimensions, outputDtype: "float",
  }, requestOptions[inputType]);
  const vectors = inInputOrder(result.data, inputs.length).map((input, i) => (
    inInputOrder(input.data, inputs[i].length).map(({embedding}) => embedding ?? [])
  ));
  return {vectors, tokens: result.usage?.totalTokens ?? 0};
}

const byteLength = (texts: string[]) => sumBy(texts, text => Buffer.byteLength(text));

function groupBySize<T>(items: T[], getSize: (item: T) => number, maxSize: number): T[][] {
  const groups: T[][] = [];
  let groupSize = Infinity;
  for (const item of items) {
    const size = getSize(item);
    if (groupSize + size > maxSize) {
      groups.push([]);
      groupSize = 0;
    }
    groups[groups.length - 1].push(item);
    groupSize += size;
  }
  return groups;
}

export async function embedDocuments(documents: EmbeddingInput[]): Promise<EmbeddingResult> {
  const segments = documents.flatMap(({context, parts}, documentIndex) => (
    groupBySize(parts, part => byteLength([part]), maxInputBytes - byteLength(context))
      .map(segmentParts => ({documentIndex, context, input: [...context, ...segmentParts]}))
  ));
  const vectors: number[][][] = documents.map(() => []);
  let tokens = 0;
  for (const request of groupBySize(segments, ({input}) => byteLength(input), maxRequestBytes)) {
    const result = await requestEmbeddings(request.map(({input}) => input), "document");
    tokens += result.tokens;
    for (const [i, {documentIndex, context}] of request.entries()) {
      vectors[documentIndex].push(...result.vectors[i].slice(context.length));
    }
  }
  return {vectors, tokens};
}

export async function embedSearchQuery(query: string): Promise<number[]> {
  const {vectors} = await requestEmbeddings([[query]], "query");
  return vectors[0][0];
}
