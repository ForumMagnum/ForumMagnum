import type { z } from "zod";
import { captureException } from "@/lib/sentryWrapper";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { getIpRange, takeRateLimitTokens, type AgentApiCaller, type IpRange } from "./rateLimit";

export type AgentApiTransport = "mcp" | "markdown" | "onSiteModel";

/**
 * The most characters of content one call returns. MCP clients reject or
 * truncate large tool results, and the on-site model's context is limited;
 * markdown pages are fetched whole, as they always were.
 */
const responseCharBudgets: Record<AgentApiTransport, number | null> = {
  mcp: 100_000,
  onSiteModel: 60_000,
  markdown: null,
};

export interface OperationRunContext {
  context: ResolverContext
  allowedItems: number
  retryAfterSeconds: number | null
  charBudget: number | null
}

interface AgentApiOperationSpec<Schema extends z.ZodObject, Result> {
  name: string
  title: string
  description: string
  inputSchema: Schema
  countItems: (input: z.infer<Schema>) => number
  run: (input: z.infer<Schema>, runContext: OperationRunContext) => Promise<Result>
  isUnavailable: (result: Result) => boolean
  render: (result: Result) => string
}

/**
 * `context` decides what the caller may read: MCP and the on-site model read as
 * a logged-out visitor, markdown pages as whoever requested them.
 */
export interface AgentApiInvocation {
  caller: AgentApiCaller
  context: ResolverContext
  transport: AgentApiTransport
}

export type AgentApiOutcome =
  | { status: "ok", text: string }
  | { status: "unavailable", text: string }
  | { status: "rate_limited", text: string, retryAfterSeconds: number }
  | { status: "error", text: string };

export interface AgentApiOperation {
  name: string
  title: string
  description: string
  inputSchema: z.ZodObject
  execute: (rawInput: unknown, invocation: AgentApiInvocation) => Promise<AgentApiOutcome>
}

type AgentToolCallStatus = AgentApiOutcome["status"];

interface AgentToolCallEvent {
  tool: string
  transport: AgentApiTransport
  signedIn: boolean
  ipRange: IpRange | null
  itemCount: number
  grantedItems: number
  latencyMs: number
  status: AgentToolCallStatus
}

function captureAgentToolCall(event: AgentToolCallEvent) {
  serverCaptureEvent("agentToolCall", { ...event });
}

export function formatRetryAfter(seconds: number): string {
  return seconds === 1 ? "1 second" : `${seconds} seconds`;
}

export function defineAgentApiOperation<Schema extends z.ZodObject, Result>(
  spec: AgentApiOperationSpec<Schema, Result>,
): AgentApiOperation {
  return {
    name: spec.name,
    title: spec.title,
    description: spec.description,
    inputSchema: spec.inputSchema,
    execute: (rawInput, invocation) => executeOperation(spec, rawInput, invocation),
  };
}

async function executeOperation<Schema extends z.ZodObject, Result>(
  spec: AgentApiOperationSpec<Schema, Result>,
  rawInput: unknown,
  { caller, context, transport }: AgentApiInvocation,
): Promise<AgentApiOutcome> {
  const startTime = Date.now();
  const input = spec.inputSchema.parse(rawInput);
  const itemCount = spec.countItems(input);
  const callDescription = {
    tool: spec.name,
    transport,
    signedIn: !!context.currentUser,
    ipRange: caller.kind === "external" ? getIpRange(caller.ip) : null,
    itemCount,
  };

  const { granted, retryAfterSeconds } = await takeRateLimitTokens(caller, itemCount);
  if (granted === 0 && retryAfterSeconds !== null) {
    captureAgentToolCall({ ...callDescription, grantedItems: 0, latencyMs: Date.now() - startTime, status: "rate_limited" });
    return { status: "rate_limited", text: `Rate limit reached. Retry in ${formatRetryAfter(retryAfterSeconds)}.`, retryAfterSeconds };
  }

  const outcome = await runAndRender(spec, input, { context, allowedItems: granted, retryAfterSeconds, charBudget: responseCharBudgets[transport] });
  captureAgentToolCall({ ...callDescription, grantedItems: granted, latencyMs: Date.now() - startTime, status: outcome.status });
  return outcome;
}

async function runAndRender<Schema extends z.ZodObject, Result>(
  spec: AgentApiOperationSpec<Schema, Result>,
  input: z.infer<Schema>,
  runContext: OperationRunContext,
): Promise<AgentApiOutcome> {
  try {
    const result = await spec.run(input, runContext);
    const text = spec.render(result);
    return spec.isUnavailable(result) ? { status: "unavailable", text } : { status: "ok", text };
  } catch (e) {
    captureException(e);
    return { status: "error", text: `${spec.name} failed with an internal error. It has been reported to the LessWrong team.` };
  }
}
