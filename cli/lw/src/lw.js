#!/usr/bin/env node
import { once } from "node:events";
import { stripVTControlCharacters } from "node:util";
import { batches, createClient, fullDocument, pages, request, totalCount } from "./client.js";
import { exportDocuments } from "./export.js";
import { help, parse, requests } from "./input.js";

async function* read(client, config) {
  const {command, operation, values} = config;
  for await (const batch of batches(requests(config))) {
    const results = await request(client, operation, batch);
    for (const [index, result] of results.entries()) {
      const item = batch[index];
      if (command === "count" && !values.page) {
        yield await totalCount(client, item, result);
      } else if (values.all && operation === "fetch") {
        yield await fullDocument(client, item, result);
      } else if (values.all) {
        yield* pages(client, operation, item, result);
      } else {
        yield result;
      }
    }
  }
}

async function write(text) {
  if (!process.stdout.write(text)) await once(process.stdout, "drain");
}

function readable(result) {
  const {body, ...metadata} = result;
  const header = JSON.stringify(metadata, null, 2);
  return typeof body === "string" ? `${header}\n\n${stripVTControlCharacters(body)}\n` : header;
}

async function main([command, ...args]) {
  if (!command || [command, ...args].some(arg => arg === "--help" || arg === "-h")) {
    console.log(help);
    return;
  }
  const config = parse(command, args);
  const {values, defaults} = config;
  const client = createClient(values);
  const results = command === "export" ? [await exportDocuments(client, values, defaults)] : read(client, config);
  let first = true;
  if (values.json) await write("[");
  try {
    for await (const result of results) {
      if (result.status !== "ok") process.exitCode = 1;
      if (values.json) {
        await write((first ? "" : ",") + JSON.stringify(result));
      } else {
        const output = values.jsonl || !process.stdout.isTTY ? JSON.stringify(result) : readable(result);
        await write(output + "\n");
      }
      first = false;
    }
  } finally {
    if (values.json) await write("]\n");
  }
}

process.stdout.on("error", error => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});
main(process.argv.slice(2)).catch(error => {
  console.error(`lw: ${error.message}`);
  process.exitCode = 1;
});
