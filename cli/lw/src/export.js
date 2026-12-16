import { open } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { fullDocument, request } from "./client.js";

async function append(file, offset, text) {
  const data = Buffer.from(text);
  let written = 0;
  while (written < data.length) {
    const {bytesWritten} = await file.write(data, written, data.length - written, offset + written);
    if (!bytesWritten) throw new Error("Could not finish writing export");
    written += bytesWritten;
  }
  return offset + written;
}

function applyPage(state, page) {
  for (const [ref] of page.completed) state.seen.add(ref);
  for (const {ref} of page.failures) state.seen.add(ref);
  state.failed += page.failures.length;
  state.incomplete ||= page.incomplete;
  state.offset = page.offset;
  state.cursor = page.cursor;
  state.done = page.done;
  state.coverage = page.coverage;
  state.topK = page.topK;
}

async function initialize(client, selection, output, journal, resume) {
  const {dev, ino, size} = await output.stat();
  const identity = {origin: client.origin, agent: client.agent, dev, ino};
  const state = {
    selection, offset: 0, journalOffset: 0, seen: new Set(), failed: 0, incomplete: false, done: false,
  };
  if (!resume) {
    const header = JSON.stringify({identity, selection});
    state.journalOffset = await append(journal, 0, header + "\n");
    await journal.sync();
    return state;
  }

  const journalSize = (await journal.stat()).size;
  for await (const line of journal.readLines({autoClose: false})) {
    const end = state.journalOffset + Buffer.byteLength(line) + 1;
    if (end > journalSize) break;
    const record = JSON.parse(line);
    if (state.journalOffset === 0) {
      if (!isDeepStrictEqual(record.identity, identity)) throw new Error("Output file, site or agent differs from checkpoint");
      if (Object.keys(selection).length && !isDeepStrictEqual(record.selection, selection)) {
        throw new Error("Export options differ from checkpoint. Omit the query and filters to resume");
      }
      state.selection = record.selection;
    } else {
      applyPage(state, record);
    }
    state.journalOffset = end;
  }
  if (!state.journalOffset || state.offset > size) throw new Error("Truncated export or checkpoint");
  // A crash between syncing the output and syncing its page entry leaves an uncommitted tail.
  if (state.journalOffset < journalSize) await journal.truncate(state.journalOffset);
  if (state.offset < size) await output.truncate(state.offset);
  return state;
}

async function fetchPage(client, state, hits, output) {
  const {fields} = state.selection;
  const refs = new Set(hits.map(hit => hit.ref));
  const items = [];
  for (const ref of refs) {
    if (typeof ref !== "string") throw new Error("Missing search reference");
    if (!state.seen.has(ref)) items.push({ref, fields: fields && [...new Set([...fields, "revision"])]});
  }

  const results = await request(client, "fetch", items);
  let offset = state.offset;
  const completed = [];
  const failures = [];
  for (const [index, item] of items.entries()) {
    const result = await fullDocument(client, item, results[index]);
    if (result.status === "ok") {
      if (result.ref !== item.ref) throw new Error("Fetch returned the wrong reference");
      offset = await append(output, offset, JSON.stringify(result) + "\n");
      completed.push([result.ref, result.revision]);
    } else {
      const failure = {ref: item.ref, status: result.status, message: result.message};
      console.error(JSON.stringify(failure));
      failures.push(failure);
    }
  }
  await output.sync();
  return {offset, completed, failures};
}

async function download(client, output, journal, state) {
  const selection = {limit: 50, ...state.selection, fields: ["ref"]};
  let restarted = false;
  while (!state.done) {
    const [result] = await request(client, "search", [{...selection, cursor: state.cursor}]);
    if (result.status === "invalid_cursor" && state.cursor && !restarted) {
      console.error("Search cursor expired. Restarting and skipping checkpointed references.");
      state.cursor = undefined;
      restarted = true;
      continue;
    }
    if (result.status !== "ok") return result;
    if (result.nextCursor && result.nextCursor === state.cursor) throw new Error("Repeated export cursor");

    const {offset, completed, failures} = await fetchPage(client, state, result.hits, output);
    const blocked = failures.some(failure => failure.status !== "unavailable");
    const page = {
      offset, completed, cursor: blocked ? state.cursor : result.nextCursor, done: !blocked && !result.nextCursor,
      failures: failures.filter(failure => failure.status === "unavailable"),
      incomplete: result.incomplete, coverage: result.coverage, topK: result.topK,
    };
    state.journalOffset = await append(journal, state.journalOffset, JSON.stringify(page) + "\n");
    await journal.sync();
    applyPage(state, page);
    if (blocked) throw new Error("Fetch failed. Resume this export to retry unfinished records");
    if (client.verbose) console.error(`Processed ${state.seen.size} references (${state.failed} unavailable)`);
  }
  return {
    status: state.failed || state.incomplete ? "partial" : "ok",
    written: state.seen.size - state.failed, failed: state.failed, incomplete: state.incomplete,
    coverage: state.coverage, topK: state.topK,
  };
}

export async function exportDocuments(client, {output: path, resume}, selection) {
  if (!path) throw new Error("Specify --output FILE");
  const mode = resume ? "r+" : "wx+";
  await using output = await open(path, mode, 0o600);
  await using journal = await open(path + ".checkpoint.jsonl", mode, 0o600);
  const state = await initialize(client, selection, output, journal, resume);
  return await download(client, output, journal, state);
}
