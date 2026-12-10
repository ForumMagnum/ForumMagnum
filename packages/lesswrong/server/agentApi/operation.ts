import type { z } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { createAnonymousContext } from "@/server/vulcan-lib/createContexts";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { getIpRange, takeRateLimitTokens, type AgentApiCaller, type IpRange } from "./rateLimit";

export interface OperationRunContext {
  context: ResolverContext
  allowedItems: number
  retryAfterSeconds: number | null
}

interface AgentApiOperationSpec<Schema extends z.ZodObject, Result> {
  name: string
  title: string
  description: string
  inputSchema: Schema
  countItems: (input: z.infer<Schema>) => number
  run: (input: z.infer<Schema>, runContext: OperationRunContext) => Promise<Result>
  render: (result: Result) => string
}

export interface AgentApiInvocation {
  caller: AgentApiCaller
  forumType: ForumTypeString
  transport: "mcp"
}

export type AgentApiOutcome =
  | { status: "ok", text: string }
  | { status: "rate_limited", text: string };

export interface AgentApiOperation {
  name: string
  title: string
  description: string
  inputSchema: z.ZodObject
  execute: (rawInput: unknown, invocation: AgentApiInvocation) => Promise<AgentApiOutcome>
}

type AgentToolCallStatus = "ok" | "rate_limited" | "error";

interface AgentToolCallEvent {
  tool: string
  transport: AgentApiInvocation["transport"]
  signedIn: boolean
  ipRange: IpRange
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
  { caller, forumType, transport }: AgentApiInvocation,
): Promise<AgentApiOutcome> {
  const startTime = Date.now();
  const input = spec.inputSchema.parse(rawInput);
  const itemCount = spec.countItems(input);
  const context = createAnonymousContext({ forumType });
  const callDescription = {
    tool: spec.name,
    transport,
    signedIn: !!caller.userId,
    ipRange: getIpRange(caller.ip),
    itemCount,
  };

  const { granted, retryAfterSeconds } = await takeRateLimitTokens(caller, itemCount, context);
  if (granted === 0 && retryAfterSeconds !== null) {
    captureAgentToolCall({ ...callDescription, grantedItems: 0, latencyMs: Date.now() - startTime, status: "rate_limited" });
    return { status: "rate_limited", text: `Rate limit reached. Retry in ${formatRetryAfter(retryAfterSeconds)}.` };
  }

  try {
    const result = await spec.run(input, { context, allowedItems: granted, retryAfterSeconds });
    captureAgentToolCall({ ...callDescription, grantedItems: granted, latencyMs: Date.now() - startTime, status: "ok" });
    return { status: "ok", text: spec.render(result) };
  } catch (e) {
    captureAgentToolCall({ ...callDescription, grantedItems: granted, latencyMs: Date.now() - startTime, status: "error" });
    throw e;
  }
}
