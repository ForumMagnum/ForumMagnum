import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { agentNameSchema, batchSchema } from "@/lib/jsonApi";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { jsonSize, operations, runBatch, type Operation } from "@/server/reading/batch";
import { getUserFromReq } from "@/server/vulcan-lib/apollo-server/getUserFromReq";
import { getForumTypeFromRequestData } from "@/server/utils/requestUtil";
import { jsonApiEnabled } from "./guide";

const batchLimit = 256 * 1024;

export async function readJsonBody(req: Request): Promise<unknown> {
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

export async function handleJsonRequest(req: NextRequest, name: Operation) {
  if (!jsonApiEnabled()) return new Response(null, {status: 404});
  const requestId = randomUUID();
  const headers = {"X-Request-Id": requestId, "Cache-Control": "private, no-store"};
  const forumType = getForumTypeFromRequestData(req.headers, undefined);
  const agents = req.nextUrl.searchParams.getAll("agent");
  const agent = agents.length === 1 ? agentNameSchema.safeParse(agents[0]).data : undefined;
  if (agent && req.method === "GET") {
    const schema = {
      ...z.toJSONSchema(batchSchema, {io: "input"}),
      items: z.toJSONSchema(operations[name].schema, {io: "input"}),
    };
    serverCaptureEvent("jsonApiCall", {
      forumType, requestId, operation: "schema", schema: name, transport: "http", agent,
      items: 1, completed: 1, outcomes: ["ok"], bytes: jsonSize(schema),
    });
    return Response.json(schema, {headers});
  }
  const items = agent ? batchSchema.safeParse(await readJsonBody(req)).data : undefined;
  if (!agent || !items) {
    const error = agent ? "Expected a JSON array of 1–50 items up to 256 KiB" : "Supply one caller name, for example ?agent=atlas-review";
    serverCaptureEvent("jsonApiCall", {
      forumType, requestId, operation: name, transport: "http", agent, userId: null,
      items: 0, completed: 0, outcomes: [agent ? "invalid_batch" : "invalid_agent"], bytes: jsonSize({error}),
    });
    return Response.json({error}, {status: 400, headers});
  }
  const user = await getUserFromReq(req);
  const attempt = req.headers.get("X-Retry-Attempt");
  const results = await runBatch(name, items, {
    forumType, agent, requestId, signal: req.signal, transport: "http", userId: user?._id,
    runId: req.headers.get("X-Run-Id") ?? undefined,
    retryAttempt: attempt && /^[1-9]\d{0,5}$/.test(attempt) ? Number(attempt) : undefined,
  });
  return Response.json(results, {headers});
}
