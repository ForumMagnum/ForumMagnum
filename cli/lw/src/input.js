import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import bindings from "./bindings.json" with {type: "json"};

const operations = {
  search: "search", count: "search", export: "search",
  fetch: "fetch", user: "fetch", tag: "fetch",
  comments: "get_comments", links: "get_links",
};

export const help = `lw <command> [arguments] [options]

  search [QUERY]       Search writing, or omit QUERY for a listing
  fetch REF...         Read typed references or LessWrong URLs
  comments REF...      Read a discussion or subtree
  links REF...         Follow citations
  user NAME            Open a profile by name, user:ID, URL or --slug SLUG
  tag NAME             Open a wiki entry by name, tag:ID, URL or --slug SLUG
  count [QUERY]        Count keyword matches, optionally --group-by year|month|author|tag
  export [QUERY]       Save documents with --output FILE, resume with --output FILE --resume

Set LW_AGENT or use --agent NAME. Use a stable, nonsecret project label.
Set LW_BASE_URL or use --base-url ORIGIN for a local server. Use --verbose for request IDs.

Search filters     --mode keyword|semantic|hybrid  --types posts,comments
                   --author NAME  --tag NAME  --tag-match any|all  --af
                   --published-after DATE  --published-before DATE  --karma-above N
Search ranking     --sort relevance|newest|oldest|karma  --top-k N  --seed-ref REF
Discussions        --depth N  --direction replies|ancestors  --order depth_first|top|new|old
                   --sibling-order top|new|old
Citations          --direction inbound|outbound
Selection          --fields ref,title,wordCount  --limit 1..50  --cursor TOKEN
Paging             --all follows pages or joins a long fetch. Counts sum pages unless --page.
Batch input        --batch FILE (JSON array) or --stdin (one item, ref or query per line)
Output             --json (array) or --jsonl (one result per line, default when piped)

  lw search '"deceptive alignment"' --mode keyword --fields ref,match --jsonl
  lw fetch --stdin --all --jsonl < refs.txt
  lw export --author 'Author Name' --output writing.jsonl`;

function flagName(key) {
  if (key === "authors") return "author";
  if (key === "tags") return "tag";
  return key.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
}

function convert(key, type, value) {
  if (type === "array") {
    if (key === "authors" || key === "tags") return value;
    return value.flatMap(list => list.split(",").map(part => part.trim()));
  }
  if (type === "integer" || type === "number") {
    if (!value.trim() || !Number.isFinite(Number(value))) throw new Error(`Expected a number for --${flagName(key)}`);
    return Number(value);
  }
  return value;
}

function flagsFor(command, operation) {
  const fields = {...bindings[operation]};
  if (command === "search" || command === "export") fields.seedRef = "string";
  if (operation === "fetch") fields.include = "array";
  if (command === "tag" || command === "user") fields.slug = "string";
  if (command === "count") {
    fields.groupBy = "string";
    delete fields.fields;
    delete fields.topK;
    delete fields.sort;
  }
  if (command === "export") {
    delete fields.key;
    delete fields.cursor;
  }
  return fields;
}

export function parse(command, args) {
  if (!Object.hasOwn(operations, command)) throw new Error(`Unknown command ${command}. See lw --help`);
  const operation = operations[command];
  const fields = flagsFor(command, operation);
  const string = {type: "string"};
  const boolean = {type: "boolean"};
  const options = {agent: string, "base-url": string, verbose: boolean, json: boolean, jsonl: boolean};
  if (command === "export") {
    Object.assign(options, {output: string, resume: boolean});
  } else {
    Object.assign(options, {batch: string, stdin: boolean});
    options[command === "count" ? "page" : "all"] = boolean;
  }
  for (const [key, type] of Object.entries(fields)) {
    options[flagName(key)] = {type: type === "boolean" ? "boolean" : "string", multiple: type === "array"};
  }
  const {values, positionals, tokens} = parseArgs({args, options, allowPositionals: true, tokens: true});
  if (tokens.filter(token => token.name === "agent").length > 1) throw new Error("Supply --agent only once");
  if (values.json && values.jsonl) throw new Error("Choose --json or --jsonl");
  if ([values.batch !== undefined, values.stdin, positionals.length, values.slug !== undefined].filter(Boolean).length > 1) {
    throw new Error("Choose positional arguments, --batch, --stdin or --slug");
  }
  const defaults = {};
  for (const [key, type] of Object.entries(fields)) {
    const value = values[flagName(key)];
    if (value !== undefined) defaults[key] = convert(key, type, value);
  }
  if (operation === "search" && positionals.length > 1) throw new Error("Quote a multi-word query");
  if (command === "export" && positionals.length) defaults.query = positionals[0];
  return {command, operation, values, defaults, positionals};
}

async function* inputs({values, positionals, operation}) {
  if (values.batch !== undefined) {
    const items = JSON.parse(await readFile(values.batch, "utf8"));
    if (!Array.isArray(items)) throw new Error("--batch expects a JSON array");
    yield* items;
  } else if (values.stdin) {
    for await (const line of createInterface({input: process.stdin, crlfDelay: Infinity})) {
      const text = line.trim();
      if (text) yield text.startsWith("{") ? JSON.parse(text) : text;
    }
  } else if (positionals.length) {
    yield* positionals;
  } else if (operation === "search" || values.slug !== undefined) {
    yield {};
  } else {
    throw new Error("Supply a reference, name, --batch or --stdin");
  }
}

function itemFromText(command, operation, text) {
  if (operation === "search") return {query: text};
  if (command === "tag" || command === "user") {
    if (!text.startsWith(command + ":") && !/^https?:\/\//i.test(text)) return {name: text};
  }
  return {ref: text};
}

export async function* requests(config) {
  const {command, operation, defaults} = config;
  for await (const raw of inputs(config)) {
    const input = typeof raw === "string" ? itemFromText(command, operation, raw) : raw;
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      yield input;
      continue;
    }
    const item = {...defaults, ...input};
    if (command === "count") {
      item.result = "counts";
      item.mode ??= "keyword";
    }
    if (command === "user" || command === "tag") {
      if (item.ref === undefined) item.type = command;
      if (!item.fields) item.include ??= ["recentPosts", "recentComments"];
    }
    yield item;
  }
}
