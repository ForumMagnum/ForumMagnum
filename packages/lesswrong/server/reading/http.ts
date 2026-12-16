import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import {
  agentNameSchema, commentsItemSchema, fetchItemSchema, linksItemSchema, researchBatchSchema, searchItemSchema, searchMode,
} from "@/lib/researchApi";
import { executePromiseQueue } from "@/lib/utils/asyncUtils";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { asyncLocalStorage, type BackendWork } from "@/server/perfMetrics";
import { getUserFromReq } from "@/server/vulcan-lib/apollo-server/getUserFromReq";
import { getForumTypeFromRequestData } from "@/server/utils/requestUtil";
import { getComments } from "./comments";
import { createReadingContext, type ReadingContext } from "./documents";
import { fetchDocument } from "./fetch";
import { researchApiEnabled } from "./guide";
import { getLinks } from "./links";
import { searchDocuments } from "./search";

const batchLimit = 256 * 1024;
const responseLimit = 3 * 1024 * 1024;
const keyedItem = z.object({key: z.string().max(128)});

export async function readResearchJson(req: Request): Promise<unknown> {
  if (!req.body || Number(req.headers.get("content-length")) > batchLimit) return null;
  const reader = req.body.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > batchLimit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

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

const operations = {
  search: operation(searchItemSchema, searchDocuments, searchMode),
  fetch: operation(fetchItemSchema, fetchDocument),
  get_comments: operation(commentsItemSchema, getComments),
  get_links: operation(linksItemSchema, getLinks),
};

type Operation = keyof typeof operations;

async function runItem(raw: unknown, name: Operation, batch: Batch, requestId: string): Promise<Outcome> {
  try {
    return await operations[name].execute(raw, batch);
  } catch (error) {
    const reason = error instanceof Error ? error.name : "UnknownError";
    // eslint-disable-next-line no-console
    console.error("Research request failed", {requestId, operation: name, reason});
    const timeout = asyncLocalStorage.getStore()?.signal?.aborted || reason === "TimeoutError" ||
      (error instanceof Error && "code" in error && error.code === "57014");
    return {status: timeout ? "timeout" : "error", retryable: true};
  }
}

function jsonSize(value: unknown) {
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
  serverCaptureEvent("researchApiCall", {
    forumType, transport, agent, requestId, userId: userId ?? null, clientId,
    runId: agentNameSchema.safeParse(options.runId).data, retryAttempt,
    operation: name, modes: batch.modes, elapsedMs: Date.now() - started, backendWork,
    items: items.length, completed: results.filter(result => result.status === "ok").length,
    outcomes: results.map(result => result.status), bytes: jsonSize(results),
    resultCount: results.reduce((total, result) => total + resultCount(result), 0),
  });
  return results;
}

export async function runResearchBatch(name: Operation, items: unknown[], options: BatchOptions) {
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

export async function researchRequest(req: NextRequest, name: Operation) {
  if (!researchApiEnabled()) return new Response(null, {status: 404});
  const requestId = randomUUID();
  const headers = {"X-Request-Id": requestId, "Cache-Control": "private, no-store"};
  const forumType = getForumTypeFromRequestData(req.headers, undefined);
  const agents = req.nextUrl.searchParams.getAll("agent");
  const agent = agents.length === 1 ? agentNameSchema.safeParse(agents[0]).data : undefined;
  if (agent && req.method === "GET") {
    const schema = {
      ...z.toJSONSchema(researchBatchSchema, {io: "input"}),
      items: z.toJSONSchema(operations[name].schema, {io: "input"}),
    };
    serverCaptureEvent("researchApiCall", {
      forumType, requestId, operation: "schema", schema: name, transport: "http", agent,
      items: 1, completed: 1, outcomes: ["ok"], bytes: jsonSize(schema),
    });
    return Response.json(schema, {headers});
  }
  const items = agent ? researchBatchSchema.safeParse(await readResearchJson(req)).data : undefined;
  if (!agent || !items) {
    const error = agent ? "Expected a JSON array of 1–50 items up to 256 KiB" : "Supply one caller name, for example ?agent=atlas-review";
    serverCaptureEvent("researchApiCall", {
      forumType, requestId, operation: name, transport: "http", agent, userId: null,
      items: 0, completed: 0, outcomes: [agent ? "invalid_batch" : "invalid_agent"], bytes: jsonSize({error}),
    });
    return Response.json({error}, {status: 400, headers});
  }
  const user = await getUserFromReq(req);
  const attempt = req.headers.get("X-Retry-Attempt");
  const results = await runResearchBatch(name, items, {
    forumType, agent, requestId, signal: req.signal, transport: "http", userId: user?._id,
    runId: req.headers.get("X-Run-Id") ?? undefined,
    retryAttempt: attempt && /^[1-9]\d{0,5}$/.test(attempt) ? Number(attempt) : undefined,
  });
  return Response.json(results, {headers});
}
