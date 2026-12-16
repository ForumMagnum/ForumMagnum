import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import bindings from "./bindings.json" with {type: "json"};

const maxBytes = 256 * 1024;
const maxRetries = 3;

export function createClient(options) {
  const agent = options.agent ?? process.env.LW_AGENT;
  if (!agent || !new RegExp(bindings.agentPattern).test(agent)) {
    throw new Error("Set LW_AGENT or --agent to a stable project label, e.g. atlas-review (2–64 letters, digits, dots, underscores or dashes, starting with a letter or digit)");
  }
  const url = new URL(options["base-url"] ?? process.env.LW_BASE_URL ?? "https://www.lesswrong.com");
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Use a site origin for --base-url, e.g. http://localhost:3000");
  }
  const runId = randomUUID();
  if (options.verbose) console.error(`lw agent=${agent} run=${runId} origin=${url.origin}`);
  return {origin: url.origin, agent, runId, verbose: options.verbose, retryAt: 0};
}

export async function* batches(items) {
  let batch = [];
  let bytes = 2;
  for await (const item of items) {
    const size = Buffer.byteLength(JSON.stringify(item));
    if (batch.length && bytes + size + 1 > maxBytes) {
      yield batch;
      batch = [];
      bytes = 2;
    }
    bytes += size + (batch.length ? 1 : 0);
    batch.push(item);
    if (batch.length === bindings.maxItems || bytes >= maxBytes) {
      yield batch;
      batch = [];
      bytes = 2;
    }
  }
  if (batch.length) yield batch;
}

function delaySeconds(value) {
  if (!value) return 0;
  if (Number(value) >= 0) return Number(value);
  return Math.max(0, (Date.parse(value) - Date.now()) / 1000) || 0;
}

function failed(items, message, retryable, retryAfter) {
  return items.map(item => ({key: item?.key, status: "error", message, retryable, retryAfter}));
}

async function post(client, operation, items, attempt) {
  const body = JSON.stringify(items);
  if (Buffer.byteLength(body) > maxBytes) {
    return failed(items, "Request exceeds 256 KiB", false);
  }
  const delay = client.retryAt - Date.now();
  if (delay > 60000) return failed(items, "Server requested a longer delay", true, Math.ceil(delay / 1000));
  if (delay > 0) await sleep(delay);
  const url = new URL(`/api/v1/${operation}`, client.origin);
  url.searchParams.set("agent", client.agent);
  const headers = {"Content-Type": "application/json", "X-Run-Id": client.runId};
  if (attempt) headers["X-Retry-Attempt"] = String(attempt);
  let response;
  try {
    response = await fetch(url, {method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(30000)});
  } catch (error) {
    return failed(items, error.cause?.message ?? error.message, true);
  }

  const requestId = response.headers.get("x-request-id");
  const retryAfter = delaySeconds(response.headers.get("retry-after"));
  if (retryAfter) client.retryAt = Date.now() + retryAfter * 1000;
  const results = await response.json().catch(() => null);
  const diagnostic = `${operation} HTTP ${response.status} request=${requestId ?? "unknown"}`;
  if (!response.ok) {
    const retryable = [408, 429, 500, 502, 503, 504].includes(response.status);
    return failed(items, results?.error ? `${diagnostic} ${results.error}` : diagnostic, retryable, retryAfter);
  }
  if (!Array.isArray(results) || results.length !== items.length || results.some(r => typeof r?.status !== "string")) {
    return failed(items, `${diagnostic} invalid response batch`, false);
  }
  if (client.verbose || results.some(r => r.status !== "ok")) console.error(diagnostic);
  if (retryAfter) {
    for (const result of results.filter(shouldRetry)) {
      result.retryAfter = Math.max(result.retryAfter ?? 0, retryAfter);
    }
  }
  return results;
}

function shouldRetry(result) {
  return result.status === "deferred" ||
    (result.retryable && ["timeout", "error"].includes(result.status));
}

export async function request(client, operation, items) {
  const results = [];
  let pending = items.map((item, index) => ({item, index}));
  for (let attempt = 0; pending.length; attempt++) {
    const responses = await post(client, operation, pending.map(entry => entry.item), attempt);
    for (const [i, entry] of pending.entries()) results[entry.index] = responses[i];
    pending = pending.filter(entry => shouldRetry(results[entry.index]));
    if (!pending.length || attempt === maxRetries) break;
    const seconds = Math.max(2 ** attempt, ...pending.map(entry => results[entry.index].retryAfter ?? 0));
    if (seconds > 60) break;
    console.error(`Retrying ${pending.length} ${operation} item(s) in ${seconds}s`);
    await sleep(seconds * 1000);
  }
  return results;
}

export async function* pages(client, operation, item, first) {
  let page = first;
  let cursor = item?.cursor;
  for (;;) {
    yield page;
    if (page.status !== "ok" || !page.nextCursor) return;
    if (page.nextCursor === cursor) throw new Error("API returned the same cursor twice");
    cursor = page.nextCursor;
    [page] = await request(client, operation, [{...item, cursor}]);
  }
}

export async function fullDocument(client, item, first) {
  if (!first.nextCursor) return first;
  const parts = [];
  const continuation = {ref: first.ref, key: item.key, fields: item.fields, cursor: item.cursor};
  for await (const page of pages(client, "fetch", continuation, first)) {
    if (page.status !== "ok") return page;
    if (page.ref !== first.ref || page.revision !== first.revision || typeof page.body !== "string") {
      throw new Error("Inconsistent fetch continuation");
    }
    parts.push(page.body);
  }
  return {...first, body: parts.join(""), nextCursor: undefined};
}

export async function totalCount(client, item, first) {
  const groups = new Map();
  let count = 0;
  let incomplete = false;
  for await (const page of pages(client, "search", item, first)) {
    if (page.status !== "ok") return page;
    if (!Number.isSafeInteger(page.count)) throw new Error("Expected a count from search");
    count += page.count;
    incomplete ||= page.incomplete;
    for (const group of page.groups ?? []) {
      groups.set(group.value, (groups.get(group.value) ?? 0) + group.count);
    }
  }
  const totals = Array.from(groups, ([value, count]) => ({value, count}));
  return {...first, count, incomplete, groups: first.groupBy ? totals : undefined, nextCursor: undefined};
}
