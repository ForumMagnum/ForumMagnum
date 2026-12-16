import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { appendFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { json, text } from "node:stream/consumers";
import { after, before, test } from "node:test";

const directory = await mkdtemp(join(tmpdir(), "installed-lw-"));
const executable = join(directory, "node_modules/.bin/lw");

before(() => {
  const archive = execFileSync("npm", ["pack", "--silent", "--offline", "--pack-destination", directory], {encoding: "utf8"}).trim();
  execFileSync("npm", ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", join(directory, archive)], {cwd: directory});
});
after(() => rm(directory, {recursive: true, force: true}));

async function fixture(t, replies) {
  const calls = [];
  const server = createServer(async (req, res) => {
    const items = await json(req);
    const call = {url: req.url, headers: req.headers, items, time: Date.now()};
    calls.push(call);
    const reply = replies.shift();
    if (typeof reply === "function") return reply(res, call);
    res.writeHead(reply ? 200 : 400, {"X-Request-Id": "test-id"});
    res.end(JSON.stringify(reply ?? {error: "Unexpected request"}));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const env = {...process.env, LW_BASE_URL: `http://127.0.0.1:${server.address().port}`, LW_AGENT: "test-study"};
  function start(args, overrides) {
    const child = spawn(executable, args, {cwd: directory, env: {...env, ...overrides}});
    t.after(() => child.kill());
    return child;
  }
  async function run(args, input, overrides) {
    const child = start(args, overrides);
    child.stdin.end(input);
    const [[code], stdout, stderr] = await Promise.all([once(child, "close"), text(child.stdout), text(child.stderr)]);
    return {code, stdout, stderr};
  }
  return {calls, start, run};
}

function lines(stdout) {
  return stdout.trimEnd().split("\n").map(line => JSON.parse(line));
}

test("installed search → choose refs → fetch preserves keys, failures and continuations", async t => {
  const first = {key: "a", status: "ok", hits: [{ref: "post:p"}], nextCursor: "search2"};
  const second = {key: "b", status: "ok", hits: [{ref: "comment:c"}], incomplete: true};
  const bad = {key: "c", status: "invalid", message: "Unknown field"};
  const {calls, run} = await fixture(t, [
    [first, {key: "b", status: "deferred", retryAfter: 1}, bad],
    [second],
    [{status: "ok", ref: "post:p", revision: "1", body: "a🐣", nextCursor: "more"}, {status: "unavailable"}],
    [{status: "ok", ref: "post:p", revision: "1", body: "b\n"}],
  ]);
  const queries = [{key: "a", query: "one"}, {key: "b", query: "two"}, {key: "c", wrong: 1}];
  await writeFile(join(directory, "queries.json"), JSON.stringify(queries));
  const hits = await run(["search", "--batch", "queries.json", "--jsonl"]);
  assert.equal(hits.code, 1);
  assert.match(hits.stderr, /test-id/);
  assert.deepEqual(lines(hits.stdout), [first, second, bad]);
  assert.deepEqual(calls[0].items, queries);
  assert.deepEqual(calls[1].items, [queries[1]]);
  assert.ok(calls[1].time - calls[0].time >= 990);
  assert.equal(calls[1].headers["x-retry-attempt"], "1");
  const selected = lines(hits.stdout).flatMap(result => result.hits ?? []).map(hit => hit.ref);
  const fetched = await run(["fetch", "--stdin", "--all", "--jsonl"], selected.join("\n"));
  assert.equal(fetched.code, 1);
  assert.deepEqual(lines(fetched.stdout), [
    {status: "ok", ref: "post:p", revision: "1", body: "a🐣b\n"}, {status: "unavailable"},
  ]);
  assert.deepEqual(calls[2].items, [{ref: "post:p"}, {ref: "comment:c"}]);
  assert.deepEqual(calls[3].items, [{ref: "post:p", cursor: "more"}]);
  assert.deepEqual(calls.map(call => call.url), ["search", "search", "fetch", "fetch"].map(op => `/api/v1/${op}?agent=test-study`));
  const ids = calls.map(call => call.headers["x-run-id"]);
  assert.ok(ids.every(Boolean));
  assert.equal(ids[0], ids[1]);
  assert.equal(ids[2], ids[3]);
  assert.notEqual(ids[0], ids[2]);
  assert.ok(calls.every(call => !call.headers.cookie && !call.headers.authorization));
});

test("one request for each shortcut, filters and paged count aggregation", async t => {
  const ok = {status: "ok"};
  const counts = {status: "ok", groupBy: "month", count: 2, groups: [{value: "2025-01", count: 2}]};
  const {calls, run} = await fixture(t, [
    [ok], [ok], [ok], [ok], [{...ok, links: [], nextCursor: "inbound2"}], [{...ok, links: [{sourceRef: "post:q", targetRef: "post:p"}]}],
    [{...counts, nextCursor: "count2", incomplete: true}], [{...counts, incomplete: false}],
  ]);
  for (const args of [
    ["user", "Alex Q"], ["tag", "--slug", "rationality", "--fields", "name,slug"],
    ["search", "--author", "A, B", "--author", "C", "--tag", "X", "--af", "--types", "posts,comments", "--limit", "3", "--karma-above=-2"],
    ["comments", "post:p", "--direction", "replies", "--depth", "1", "--sibling-order", "old", "--fields", "body,replyCount"],
  ]) {
    const output = await run(args);
    assert.equal(output.code, 0, output.stderr);
  }
  const links = await run(["links", "post:p", "--direction", "inbound", "--all", "--json"]);
  assert.equal(JSON.parse(links.stdout)[1].links[0].sourceRef, "post:q");
  const count = await run(["count", "theory", "--group-by", "month", "--published-after", "2025-01-01"]);
  assert.deepEqual(JSON.parse(count.stdout), {...counts, count: 4, groups: [{value: "2025-01", count: 4}], incomplete: true});
  assert.deepEqual(calls.map(call => call.items[0]), [
    {type: "user", name: "Alex Q", include: ["recentPosts", "recentComments"]},
    {type: "tag", slug: "rationality", fields: ["name", "slug"]},
    {authors: ["A, B", "C"], tags: ["X"], af: true, types: ["posts", "comments"], limit: 3, karmaAbove: -2},
    {ref: "post:p", direction: "replies", depth: 1, siblingOrder: "old", fields: ["body", "replyCount"]},
    {ref: "post:p", direction: "inbound"}, {ref: "post:p", direction: "inbound", cursor: "inbound2"},
    {query: "theory", result: "counts", mode: "keyword", groupBy: "month", publishedAfter: "2025-01-01"},
    {query: "theory", result: "counts", mode: "keyword", groupBy: "month", publishedAfter: "2025-01-01", cursor: "count2"},
  ]);
  assert.deepEqual(calls.map(call => call.url.split("?")[0].split("/").pop()),
    ["fetch", "fetch", "search", "get_comments", "get_links", "get_links", "search", "search"]);
});

test("stdin streams bounded batches before EOF and waits for firewall retry guidance", async t => {
  const success = (res, call) => res.end(JSON.stringify(call.items.map(item => ({...item, status: "ok"}))));
  const {calls, start} = await fixture(t, [
    res => res.writeHead(429, {"Retry-After": "1"}).end("slow down"), success, success,
  ]);
  const child = start(["fetch", "--stdin", "--jsonl"]);
  const closed = once(child, "close");
  const output = text(child.stdout);
  child.stdin.write(Array.from({length: 50}, (_, i) => `post:${i}\n`).join(""));
  const [chunk] = await once(child.stdout, "data");
  assert.match(chunk.toString(), /post:0/);
  child.stdin.end("post:50\n");
  assert.equal((await closed)[0], 0);
  assert.equal(lines(await output).length, 51);
  assert.deepEqual(calls.map(call => call.items.length), [50, 50, 1]);
  assert.ok(calls[1].time - calls[0].time >= 990);
});

test("agent is required once and invalid inputs never start a request", async t => {
  const {calls, run} = await fixture(t, []);
  for (const args of [[], ["--agent", "a b"], ["--agent", "aa", "--agent", "bb"]]) {
    const result = await run(["search", ...args], "", {LW_AGENT: ""});
    assert.equal(result.code, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /agent/i);
  }
  assert.equal(calls.length, 0);
});

test("interrupted export resumes after cursor expiry and reports a withdrawn document", async t => {
  const {promise: interrupted, resolve} = Promise.withResolvers();
  const a = {ref: "post:a"};
  const b = {ref: "post:b"};
  const c = {ref: "comment:c"};
  const first = {status: "ok", ...a, revision: "a1", body: "body 🪐"};
  const second = {status: "ok", ...c, revision: "c1", body: "text"};
  const {calls, start, run} = await fixture(t, [
    [{status: "ok", hits: [a], nextCursor: "expired", incomplete: false}],
    [{...first, body: "body ", nextCursor: "text2"}],
    [{...first, body: "🪐"}],
    () => resolve(),
    [{status: "invalid_cursor"}],
    [{status: "ok", hits: [a, b, c, c], incomplete: false}],
    [{status: "unavailable"}, second],
  ]);
  const path = join(directory, "writing.jsonl");
  const journal = path + ".checkpoint.jsonl";
  const args = ["export", "--output", path];
  const child = start([...args, "--author", "Alice", "--limit", "4"]);
  const closed = once(child, "close");
  await interrupted;
  child.kill("SIGKILL");
  await closed;
  assert.deepEqual(lines(await readFile(path, "utf8")), [first]);
  const entries = lines(await readFile(journal, "utf8"));
  assert.deepEqual(entries[0].selection, {authors: ["Alice"], limit: 4});
  assert.deepEqual(entries[1].completed, [["post:a", "a1"]]);
  assert.equal(entries[1].cursor, "expired");
  await appendFile(path, '{"ref": "not committed"}\n');
  await appendFile(journal, '{"cursor":');
  assert.equal((await run(args)).code, 1);
  assert.match((await run([...args, "--resume", "--author", "Bob"])).stderr, /differ/);
  const result = await run([...args, "--resume", "--jsonl"]);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /expired/);
  assert.match(result.stderr, /post:b/);
  assert.deepEqual(JSON.parse(result.stdout), {status: "partial", written: 2, failed: 1, incomplete: false});
  assert.deepEqual(lines(await readFile(path, "utf8")), [first, second]);
  assert.deepEqual(calls[0].items, [{authors: ["Alice"], limit: 4, fields: ["ref"]}]);
  assert.deepEqual(calls[3].items, calls[4].items);
  assert.deepEqual(calls[5].items, calls[0].items);
  assert.deepEqual(calls[6].items, [b, c]);
  assert.equal((await run([...args, "--resume"])).stdout, result.stdout);
  assert.equal(calls.length, 7);
});

test("no mixed revisions, completed siblings survive a failed continuation", async t => {
  const doc = {status: "ok", ref: "post:complete", revision: "r0", body: "complete"};
  const edited = {status: "ok", ref: "post:edited", revision: "r2", body: "new text"};
  const page = [{status: "ok", hits: [{ref: doc.ref}, {ref: edited.ref}], incomplete: true}];
  const {calls, run} = await fixture(t, [
    page, [doc, {...edited, revision: "r1", body: "old", nextCursor: "next"}], [{status: "changed"}],
    [edited],
  ]);
  const path = join(directory, "edits.jsonl");
  const args = ["export", "--output", path];
  const start = await run([...args, "--fields", "body"]);
  assert.equal(start.code, 1);
  assert.match(start.stderr, /changed/);
  assert.deepEqual(JSON.parse(start.stdout).pending, [{ref: edited.ref, status: "changed"}]);
  assert.deepEqual(lines(await readFile(path, "utf8")), [doc]);
  const resumed = await run([...args, "--resume"]);
  assert.deepEqual(JSON.parse(resumed.stdout), {status: "partial", written: 2, failed: 0, incomplete: true});
  assert.deepEqual(calls[3].items, [{ref: edited.ref, fields: ["body", "revision"]}]);
  assert.deepEqual(lines(await readFile(path, "utf8")), [doc, edited]);
});

test("split UTF-8 batches by bytes and keep later batches behind Retry-After", async t => {
  const item = {query: "こと".repeat(30000)};
  const {calls, run} = await fixture(t, [
    [{status: "invalid", key: "one"}],
    res => res.writeHead(429, {"Retry-After": "120"}).end(),
  ]);
  const input = ["one", "two", "three"].map(key => JSON.stringify({...item, key})).join("\n");
  const output = await run(["search", "--stdin", "--json"], input);
  assert.equal(output.code, 1);
  const results = JSON.parse(output.stdout);
  assert.deepEqual(results.map(result => result.key), ["one", "two", "three"]);
  assert.deepEqual(results.map(result => result.status), ["invalid", "error", "error"]);
  assert.equal(results[1].retryAfter, 120);
  assert.equal(calls.length, 2);
  assert.ok(calls.every(call => call.items.length === 1));
});

test("broad export uses the listing and preserves visible zero and hidden scores", async t => {
  const docs = [
    {status: "ok", ref: "post:zero", revision: "a", karma: 0},
    {status: "ok", ref: "post:hidden", revision: "b", karma: null, byline: null},
  ];
  const {calls, run} = await fixture(t, [
    [{status: "ok", coverage: "indexed", hits: docs.map(({ref}) => ({ref})), incomplete: false}],
    docs,
  ]);
  const path = join(directory, "public.jsonl");
  const output = await run(["export", "--output", path]);
  assert.equal(output.code, 0, output.stderr);
  assert.deepEqual(calls[0].items, [{fields: ["ref"], limit: 50}]);
  assert.deepEqual(JSON.parse(output.stdout), {status: "ok", coverage: "indexed", written: 2, failed: 0, incomplete: false});
  assert.deepEqual(lines(await readFile(path, "utf8")), docs);
});
