import type { z } from "zod";
import { captureException } from "@/lib/sentryWrapper";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";

type AgentApiTransport = "mcp" | "markdown" | "onSiteModel";

export interface OperationResult {
  status: "ok" | "unavailable"
  text: string
}

export interface OperationRunContext {
  context: ResolverContext
  charBudget: number | null
}

interface AgentApiOperationSpec<Schema extends z.ZodObject> {
  name: string
  title: string
  description: string
  inputSchema: Schema
  run: (input: z.infer<Schema>, runContext: OperationRunContext) => Promise<OperationResult>
}

export interface AgentApiInvocation {
  /**
   * Decides what may be read: MCP and the on-site model read as a logged-out
   * visitor, markdown pages as whoever requested them.
   */
  context: ResolverContext
  /**
   * The most characters of items the response may carry, or null for no
   * limit. The response's own heading and notes, a few hundred characters,
   * come on top.
   */
  charBudget: number | null
  transport: AgentApiTransport
  signedIn: boolean
  agentId: string | null
}

export type AgentApiOutcome = OperationResult | { status: "error", text: string };

export interface AgentApiOperation {
  name: string
  title: string
  description: string
  inputSchema: z.ZodObject
  execute: (rawInput: unknown, invocation: AgentApiInvocation) => Promise<AgentApiOutcome>
}

export function defineAgentApiOperation<Schema extends z.ZodObject>(spec: AgentApiOperationSpec<Schema>): AgentApiOperation {
  return {
    name: spec.name,
    title: spec.title,
    description: spec.description,
    inputSchema: spec.inputSchema,
    execute: (rawInput, invocation) => executeOperation(spec, rawInput, invocation),
  };
}

async function executeOperation<Schema extends z.ZodObject>(
  spec: AgentApiOperationSpec<Schema>,
  rawInput: unknown,
  { context, charBudget, transport, signedIn, agentId }: AgentApiInvocation,
): Promise<AgentApiOutcome> {
  const startTime = Date.now();
  const input = spec.inputSchema.parse(rawInput);
  const outcome = await runOperation(spec, input, { context, charBudget });
  serverCaptureEvent("agentToolCall", {
    tool: spec.name,
    transport,
    signedIn,
    agentId,
    latencyMs: Date.now() - startTime,
    status: outcome.status,
  });
  return outcome;
}

async function runOperation<Schema extends z.ZodObject>(
  spec: AgentApiOperationSpec<Schema>,
  input: z.infer<Schema>,
  runContext: OperationRunContext,
): Promise<AgentApiOutcome> {
  try {
    return await spec.run(input, runContext);
  } catch (e) {
    captureException(e);
    return { status: "error", text: `${spec.name} failed with an internal error. It has been reported to the LessWrong team.` };
  }
}
