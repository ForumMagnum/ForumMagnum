import { ApolloLink, type Operation } from "@apollo/client/core";
import type { BaseHttpLink } from "@apollo/client/link/http";
import {
  checkFetcher,
  defaultPrinter,
  fallbackHttpConfig,
  selectHttpOptionsAndBodyInternal,
  selectURI,
} from "@apollo/client/link/http";
import { ServerError, ServerParseError } from "@apollo/client/errors";
import { filterOperationVariables } from "@apollo/client/link/utils";
import { __DEV__ } from "@apollo/client/utilities/environment";
import { maybe } from "@apollo/client/utilities/internal/globals";
import { Observable } from "rxjs";
import { backgroundTask } from "@/server/utils/backgroundTask";

import { substituteFromObjectStore, type JsonObject, type JsonValue } from "./graphqlDeduplicatedObjectStore";
import { omitRepeatedQueries } from "./repeatedQueries";

const backupFetch = maybe(() => fetch);

type RequestEntry = {
  operation: Operation;
  subscribers: Set<unknown>;
  next: Array<(value: ApolloLink.Result) => void>;
  error: Array<(error: unknown) => void>;
  complete: Array<() => void>;
};

const MAX_RESPONSE_LINE_BYTES = 16 * 1024 * 1024;
const MAX_ERROR_RESPONSE_BYTES = 64 * 1024;

/**
 * Decode chunks only after joining them so UTF-8 characters split across
 * stream reads are preserved.
 */
function decodeResponseChunks(chunks: readonly Uint8Array[], byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(bytes);
}

/**
 * Yield the lines of a response body as they arrive.
 */
async function* readResponseLines(response: Response): AsyncGenerator<string> {
  const body = response.body;
  if (!body) return;
  if (typeof body.getReader !== "function") {
    throw new Error("Response body does not support streaming");
  }

  const reader = body.getReader();
  let lineChunks: Uint8Array[] = [];
  let lineBytes = 0;
  let streamComplete = false;

  try {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        streamComplete = true;
        break;
      }
      if (!value) continue;

      let chunkStart = 0;
      let newlineIndex = value.indexOf(0x0a, chunkStart);
      while (newlineIndex >= 0) {
        const segment = value.subarray(chunkStart, newlineIndex);
        if (lineBytes + segment.byteLength > MAX_RESPONSE_LINE_BYTES) {
          throw new Error(`Response line exceeds the ${MAX_RESPONSE_LINE_BYTES} byte limit`);
        }
        if (segment.byteLength > 0) lineChunks.push(segment);
        lineBytes += segment.byteLength;
        yield decodeResponseChunks(lineChunks, lineBytes);
        lineChunks = [];
        lineBytes = 0;
        chunkStart = newlineIndex + 1;
        newlineIndex = value.indexOf(0x0a, chunkStart);
      }

      const remaining = value.subarray(chunkStart);
      if (lineBytes + remaining.byteLength > MAX_RESPONSE_LINE_BYTES) {
        throw new Error(`Response line exceeds the ${MAX_RESPONSE_LINE_BYTES} byte limit`);
      }
      if (remaining.byteLength > 0) lineChunks.push(remaining);
      lineBytes += remaining.byteLength;
    }
    yield decodeResponseChunks(lineChunks, lineBytes);
  } finally {
    if (!streamComplete) {
      try {
        await reader.cancel().catch(() => undefined);
      } catch {
        // Preserve the original stream or parse error.
      }
    }
    reader.releaseLock();
  }
}

async function readCappedResponseText(response: Response): Promise<string> {
  const body = response.body;
  if (!body) return "";
  if (typeof body.getReader !== "function") {
    throw new Error("Response body does not support streaming");
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  let truncated = false;

  try {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;

      const remainingBytes = MAX_ERROR_RESPONSE_BYTES - byteLength;
      if (value.byteLength > remainingBytes) {
        if (remainingBytes > 0) chunks.push(value.subarray(0, remainingBytes));
        byteLength = MAX_ERROR_RESPONSE_BYTES;
        truncated = true;
        await reader.cancel();
        break;
      }

      chunks.push(value);
      byteLength += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  const bodyText = decodeResponseChunks(chunks, byteLength);
  return truncated ? `${bodyText}\n[truncated]` : bodyText;
}

/**
 * Read a response in the format written by /api/streamGraphql: a JSON array
 * with one element per line, where elements are written as they become
 * available. Calls `onElement` with each element as it arrives. Returns whether
 * the array's closing bracket was received; if it wasn't, the response was cut
 * off (eg because the server crashed or timed out).
 */
async function readJsonArrayStreamObjects(
  response: Response,
  onElement: (obj: any) => void,
): Promise<boolean> {
  let sawClosingBracket = false;
  for await (const line of readResponseLines(response)) {
    if (line.trim() === "]") {
      sawClosingBracket = true;
      continue;
    }
    const parsed = parseJsonArrayStreamLine(line, response);
    if (parsed !== undefined) onElement(parsed);
  }
  return sawClosingBracket;
}

function parseJsonArrayStreamLine(line: string, response: Response): any | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  if (trimmed === "[" || trimmed === ",") return undefined;
  const withoutTrailingComma = trimmed.endsWith(",") ? trimmed.slice(0, -1).trim() : trimmed;
  if (!withoutTrailingComma) return undefined;
  try {
    return JSON.parse(withoutTrailingComma);
  } catch (e) {
    throw new ServerParseError(e, { response, bodyText: line });
  }
}

function getMissingResultError(operationName: string | undefined, uri: string, responseWasComplete: boolean): Error {
  const name = operationName || "(anonymous)";
  return new Error(responseWasComplete
    ? `Response from ${uri} did not include a result for operation ${name}`
    : `Response from ${uri} was cut off before the result for operation ${name} arrived`
  );
}

interface PendingBatch {
  entries: Set<RequestEntry>;
  /** Infinity if none of the operations has a deadline */
  sendAt: number;
  timer?: ReturnType<typeof setTimeout>;
}

export interface StreamingGraphQLHttpLinkContextOptions extends BaseHttpLink.ContextOptions {
  /**
   * How long this operation can wait for other operations to share a request
   * with, in milliseconds, if that's longer than the default. The whole batch
   * is sent as soon as any one of its operations has waited for as long as it
   * can. An operation with a promise has no deadline until that resolves, and
   * waits for the default time from then on.
   */
  batchWait?: number | Promise<void>;
  /**
   * For mutations whose result isn't used, that have a long batchWait. If the
   * page is hidden or closed during the wait, this is sent with
   * `navigator.sendBeacon`, which gets no response, and has a result of
   * `{ data: null }`.
   */
  useBeaconWhenPageHides?: boolean;
}

interface StreamingGraphQLHttpLinkOptions extends Pick<BaseHttpLink.Shared.Options, "credentials" | "headers" | "fetch"> {
  uri: string;
  batchMax?: number;
}

const DEFAULT_BATCH_WAIT_MS = 10;

/**
 * Operations with the same key can share a request. This is copied from
 * https://github.com/apollographql/apollo-client/blob/main/src/link/batch-http/batchHttpLink.ts#L192-L206
 * but without most of the headers, because headerLink's are different for every operation
 */
function getBatchKey(operation: Operation, uri: string): string {
  const context = operation.getContext();
  const contextConfig = {
    http: context.http,
    options: context.fetchOptions,
    credentials: context.credentials,
    // A request has the headers of one of its operations, and the others need the same permissions
    linkSharingKey: context.headers?.['link-sharing-key'],
  };
  return selectURI(operation, uri) + JSON.stringify(contextConfig);
}

/**
 * Browser-only link: we **do not** attempt request-body streaming (not reliable across browsers).
 * We still stream responses and deliver each operation as soon as its `{index,result}` line arrives.
 */
export class StreamingGraphqlHttpLink extends ApolloLink {
  private readonly uri: string;
  private readonly preferredFetch?: typeof fetch;
  private readonly linkConfig: Pick<StreamingGraphQLHttpLinkOptions, "credentials" | "headers">;
  private readonly batchMax: number;

  private pendingBatchesByKey = new Map<string, PendingBatch>();

  constructor({ uri, fetch: preferredFetch, credentials, headers, batchMax = 10 }: StreamingGraphQLHttpLinkOptions) {
    super();

    if (__DEV__) {
      checkFetcher(preferredFetch || backupFetch);
    }

    this.uri = uri;
    this.preferredFetch = preferredFetch;
    this.linkConfig = { credentials, headers };
    this.batchMax = batchMax;

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          this.sendBeacons();
        }
      });
      // Closing a tab that's already hidden doesn't fire visibilitychange
      window.addEventListener("pagehide", () => this.sendBeacons());
    }
  }

  request(operation: Operation, _forward?: ApolloLink.ForwardFunction) {
    const key = getBatchKey(operation, this.uri);
    const entry: RequestEntry = {
      operation,
      subscribers: new Set(),
      next: [],
      error: [],
      complete: [],
    };

    return new Observable<ApolloLink.Result>((observer) => {
      const isFirstSubscriber = entry.subscribers.size === 0;
      entry.subscribers.add(observer);

      if (observer.next) entry.next.push(observer.next.bind(observer));
      if (observer.error) entry.error.push(observer.error.bind(observer));
      if (observer.complete) entry.complete.push(observer.complete.bind(observer));

      if (isFirstSubscriber) {
        this.addToPendingBatch(key, entry);
      }

      return () => {
        entry.subscribers.delete(observer);
        if (entry.subscribers.size > 0) return;
        this.removeFromPendingBatch(key, entry);
      };
    });
  }

  private addToPendingBatch(key: string, entry: RequestEntry) {
    const batchWait: number | Promise<void> = entry.operation.getContext().batchWait ?? DEFAULT_BATCH_WAIT_MS;
    const batch = this.pendingBatchesByKey.get(key) ?? { entries: new Set<RequestEntry>(), sendAt: Infinity };
    this.pendingBatchesByKey.set(key, batch);
    batch.entries.add(entry);

    if (typeof batchWait === "number") {
      this.sendBatchWithin(key, batch, batchWait);
    } else {
      backgroundTask(batchWait.then(() => {
        const isStillPending = this.pendingBatchesByKey.get(key)?.entries.has(entry);
        if (isStillPending) {
          this.sendBatchWithin(key, batch, DEFAULT_BATCH_WAIT_MS);
        }
      }));
    }

    if (batch.entries.size === this.batchMax) {
      this.consumeQueue(key);
    }
  }

  private sendBatchWithin(key: string, batch: PendingBatch, waitMs: number) {
    const sendAt = performance.now() + waitMs;
    if (sendAt >= batch.sendAt) return;
    clearTimeout(batch.timer);
    batch.sendAt = sendAt;
    batch.timer = setTimeout(() => this.consumeQueue(key), waitMs);
  }

  private removeFromPendingBatch(key: string, entry: RequestEntry) {
    const entries = this.pendingBatchesByKey.get(key)?.entries;
    if (!entries) return;
    entries.delete(entry);
    if (entries.size < 1) {
      this.consumeQueue(key);
    }
  }

  private sendBeacons() {
    for (const [key, batch] of [...this.pendingBatchesByKey]) {
      const entries = [...batch.entries].filter(({ operation }) => operation.getContext().useBeaconWhenPageHides);
      if (!entries.length) continue;

      const { uri, body } = this.getRequest(entries.map(({ operation }) => operation));
      // The server only accepts this content type from logged-in users. Bots and very old
      // browsers might not have sendBeacon.
      const wasQueued = navigator.sendBeacon?.(uri, new Blob([body], { type: "application/json" }));
      if (!wasQueued) continue;

      for (const entry of entries) {
        this.removeFromPendingBatch(key, entry);
        entry.next.forEach((fn) => fn({ data: null }));
        entry.complete.forEach((fn) => fn());
      }
    }
  }

  private getRequest(operations: Operation[]) {
    // The headers describe the page that the user is on. If they navigated while the first
    // operations were waiting, only the last one has those of the current page.
    const context = operations[operations.length - 1].getContext();
    const contextConfig = {
      http: context.http,
      options: context.fetchOptions,
      credentials: context.credentials,
      headers: context.headers,
    };

    const optsAndBody = operations.map((op) => {
      const result = selectHttpOptionsAndBodyInternal(
        op,
        defaultPrinter,
        fallbackHttpConfig,
        this.linkConfig,
        contextConfig,
      );
      if (result.body.variables) {
        result.body.variables = filterOperationVariables(result.body.variables, op.query);
      }
      return result;
    });

    return {
      uri: selectURI(operations[0], this.uri),
      options: optsAndBody[0].options,
      body: JSON.stringify(omitRepeatedQueries(optsAndBody.flatMap(({ body }) => body))),
    };
  }

  private consumeQueue(key: string) {
    const batch = this.pendingBatchesByKey.get(key);
    this.pendingBatchesByKey.delete(key);
    clearTimeout(batch?.timer);

    if (!batch || !batch.entries.size) return;

    const entries = Array.from(batch.entries);
    const operations = entries.map((e) => e.operation);
    const { uri: chosenURI, options, body } = this.getRequest(operations);
    const httpOptions: any = { ...options };
    httpOptions.headers = { ...(httpOptions.headers ?? {}) };
    httpOptions.headers["content-type"] = "application/json; charset=utf-8";

    if (httpOptions.method === "GET") {
      const error = new Error("streamGraphql does not support GET requests");
      entries.forEach((e) => e.error.forEach((fn) => fn(error)));
      return;
    }

    httpOptions.body = body;

    let controller: AbortController | undefined;
    if (!httpOptions.signal && typeof AbortController !== "undefined") {
      controller = new AbortController();
      httpOptions.signal = controller.signal;
    }

    const currentFetch = this.preferredFetch || maybe(() => fetch) || backupFetch;
    if (!currentFetch) {
      const error = new Error("Missing fetch implementation for StreamingBatchGraphql2EndpointHttpLink");
      entries.forEach((e) => e.error.forEach((fn) => fn(error)));
      return;
    }

    const finished = new Array<boolean>(entries.length).fill(false);
    const objectStore = new Map<string, JsonObject>();

    const onBatchError = (error: unknown) => {
      entries.forEach((entry, i) => {
        if (!finished[i]) {
          entry.error.forEach((fn) => fn(error));
        }
      });
      if (controller) controller.abort();
    };

    void currentFetch(chosenURI, httpOptions)
      .then(async (response) => {
        operations.forEach((op) => op.setContext({ response }));

        // The server responds with status 200 once it starts running
        // operations, even if they have errors, so any other status means
        // something went wrong before that or outside of the request handler
        // (eg a failure setting up the request, a timeout, or a proxy error)
        if (!response.ok) {
          const bodyText = await readCappedResponseText(response);
          throw new ServerError(`Response not successful: Received status code ${response.status}`, { response, bodyText });
        }

        const responseWasComplete = await readJsonArrayStreamObjects(response, (obj) => {
          const index = obj?.index;
          const rawResult = obj?.result;
          const storeDelta = obj?.storeDelta;
          if (typeof index !== "number" || index < 0 || index >= entries.length) return;
          if (finished[index]) return;

          if (storeDelta && typeof storeDelta === "object" && !Array.isArray(storeDelta)) {
            for (const [k, v] of Object.entries(storeDelta as Record<string, JsonObject>)) {
              if (v && typeof v === "object" && !Array.isArray(v)) {
                objectStore.set(k, v);
              }
            }
          }

          const hydrated = substituteFromObjectStore(rawResult as JsonValue, objectStore);
          entries[index].next.forEach((n) => n(hydrated as any));
          entries[index].complete.forEach((c) => c());
          finished[index] = true;
        });

        for (let i = 0; i < entries.length; i++) {
          if (!finished[i]) {
            const error = getMissingResultError(entries[i].operation.operationName, chosenURI, responseWasComplete);
            entries[i].error.forEach((fn) => fn(error));
          }
        }
      })
      .catch(onBatchError);
  }
}


