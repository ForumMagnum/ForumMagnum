import { z } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import {
  agentNameSchema, commentsItemSchema, fetchItemSchema, linksItemSchema, searchItemSchema, searchMode,
} from "@/lib/jsonApi";
import { executePromiseQueue } from "@/lib/utils/asyncUtils";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { asyncLocalStorage, type BackendWork } from "@/server/perfMetrics";
import { getComments } from "./comments";
import { createReadingContext, type ReadingContext } from "./documents";
import { fetchDocument } from "./fetch";
import { getLinks } from "./links";
import { searchDocuments } from "./search";

const responseLimit = 3 * 1024 * 1024;
const keyedItem = z.object({key: z.string().max(128)});

interface BatchOptions {
  forumType: ForumTypeString
  agent: string
  transport: "http" | "mcp" | "model"
  requestId: string
  userId?: string
  clientId?: string
  runId?: string
  retryAttempt?: number
  signal?: AbortSignal
  responseLimit?: number
}

interface Outcome {
  status: string
  [field: string]: unknown
}

interface Batch {
  context: ReadingContext
  pending: Map<string, Promise<Outcome>>
  modes: string[]
}

function operation<T extends {key?: string}>(
  schema: z.ZodType<T>,
  run: (item: T, context: ReadingContext) => Promise<Outcome>,
  mode?: (item: T) => string,
) {
  const execute = async (raw: unknown, {context, pending, modes}: Batch): Promise<Outcome> => {
    const input = schema.safeParse(raw);
    if (!input.success) return {status: "invalid", message: input.error.issues[0].message.slice(0, 256)};
    if (mode) modes.push(mode(input.data));
    const id = JSON.stringify({...input.data, key: undefined});
    const existing = pending.get(id);
    if (existing) return existing;
    const result = run(input.data, context);
    pending.set(id, result);
    return result;
  };
  return {schema, execute};
}

export const operations = {
  search: operation(searchItemSchema, searchDocuments, searchMode),
  fetch: operation(fetchItemSchema, fetchDocument),
  get_comments: operation(commentsItemSchema, getComments),
  get_links: operation(linksItemSchema, getLinks),
};

export type Operation = keyof typeof operations;

async function runItem(raw: unknown, name: Operation, batch: Batch, requestId: string): Promise<Outcome> {
  try {
    return await operations[name].execute(raw, batch);
  } catch (error) {
    const reason = error instanceof Error ? error.name : "UnknownError";
    // eslint-disable-next-line no-console
    console.error("JSON API request failed", {requestId, operation: name, reason});
    const timeout = asyncLocalStorage.getStore()?.signal?.aborted || reason === "TimeoutError" ||
      (error instanceof Error && "code" in error && error.code === "57014");
    return {status: timeout ? "timeout" : "error", retryable: true};
  }
}

export function jsonSize(value: unknown) {
  return Buffer.byteLength(JSON.stringify(value));
}

function resultCount(result: Outcome) {
  if (result.status !== "ok") return 0;
  if (typeof result.count === "number") return result.count;
  const rows = result.hits ?? result.comments ?? result.links;
  return Array.isArray(rows) ? rows.length : 1;
}

async function executeBatch(name: Operation, items: unknown[], options: BatchOptions, backendWork: BackendWork) {
  const batch: Batch = {context: createReadingContext(options.forumType), pending: new Map(), modes: []};
  const started = Date.now();
  const maxBytes = options.responseLimit ?? responseLimit;
  const deferred = items.map(raw => ({key: keyedItem.safeParse(raw).data?.key, status: "deferred", retryAfter: 1}));
  let remaining = maxBytes - jsonSize(deferred);
  const results = await executePromiseQueue<Outcome>(items.map((raw, index) => async () => {
    const fallback = deferred[index];
    if (remaining <= 0 || options.signal?.aborted || Date.now() - started >= 15000) return fallback;
    const result = {key: fallback.key, ...await runItem(raw, name, batch, options.requestId)};
    const bytes = jsonSize(result);
    const output = bytes + 2 > maxBytes
      ? {key: fallback.key, status: "too_large", message: "Reduce limit or select fewer fields"}
      : result;
    const extra = (output === result ? bytes : jsonSize(output)) - jsonSize(fallback);
    if (extra > remaining) {
      remaining = 0;
      return fallback;
    }
    remaining -= extra;
    return output;
  }), 5);
  const {forumType, transport, agent, requestId, userId, clientId, retryAttempt} = options;
  serverCaptureEvent("jsonApiCall", {
    forumType, transport, agent, requestId, userId: userId ?? null, clientId,
    runId: agentNameSchema.safeParse(options.runId).data, retryAttempt,
    operation: name, modes: batch.modes, elapsedMs: Date.now() - started, backendWork,
    items: items.length, completed: results.filter(result => result.status === "ok").length,
    outcomes: results.map(result => result.status), bytes: jsonSize(results),
    resultCount: results.reduce((total, result) => total + resultCount(result), 0),
  });
  return results;
}

export async function runBatch(name: Operation, items: unknown[], options: BatchOptions) {
  const backendWork = {
    sql: {calls: 0, ms: 0}, vector: {calls: 0, ms: 0},
    elastic: {calls: 0, ms: 0}, embedding: {calls: 0, ms: 0},
  };
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (options.signal?.aborted) abort();
  options.signal?.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(abort, 15000);
  const {signal} = controller;
  try {
    return await asyncLocalStorage.run({...asyncLocalStorage.getStore(), forumType: options.forumType, backendWork, signal},
      executeBatch, name, items, {...options, signal}, backendWork);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", abort);
  }
}
