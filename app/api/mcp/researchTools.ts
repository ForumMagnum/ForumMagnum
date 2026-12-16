import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { commentsItemSchema, fetchItemSchema, linksItemSchema, researchBatchSchema, searchItemSchema } from "@/lib/researchApi";
import { runResearchBatch } from "@/server/reading/http";

export interface McpRequest {
  forumType: ForumTypeString
  requestId: string
  agent: string
  userId?: string
  clientId?: string
  runId?: string
  retryAttempt?: number
  signal: AbortSignal
}

export const researchInstructions = [
  "Use search, fetch, get_comments and get_links for public research, even when signed in.",
  "Each takes {items: [...]} and returns {results: [...]} in order. The text repeats the structured results.",
  "Pass nextCursor as cursor on the same item. Concatenate body pages and restart on changed. Retry deferred items after retryAfter seconds.",
  "Use read_post and the editing tools only for authorized live drafts. Never send sharing keys to public tools.",
].join(" ");

function inputSchema(schema: z.ZodType) {
  // The SDK validates the envelope. Publishing the item schema as metadata leaves transforms and
  // per-item failures to the shared runner, so one bad item cannot reject the entire batch.
  const items = z.toJSONSchema(schema, {
    io: "input",
    target: "draft-7",
    override({jsonSchema}) {
      if (jsonSchema.format === "date" || jsonSchema.format === "date-time") delete jsonSchema.pattern;
    },
  });
  delete items.$schema;
  return z.strictObject({items: researchBatchSchema.meta({items})});
}

const publicTools = [
  {
    name: "search",
    description: [
      "Find public posts and comments by text (hybrid by default), by similarity to seedRef, or omit both to list.",
      "Filter authors and tags directly by name, slug, URL or ref. Search users, tags or sequences separately by keyword.",
      "For counts use a listing or keyword query with result set to counts. Sum counts and groups across pages. Check incomplete for coverage.",
    ].join(" "),
    inputSchema: inputSchema(searchItemSchema),
  },
  {
    name: "fetch",
    description: [
      "Read public Markdown or selected fields. Use ref for a LessWrong URL or typed ID (post:ID, comment:ID, user:ID, tag:ID, sequence:ID).",
      `For exact lookup use {"type":"user","name":"John Wentworth"} for a profile or {"type":"tag","name":"Goodhart's Law"} for a wiki page.`,
      "A slug can replace name except for sequences. Resolve ambiguous names with a candidate ref. Use read_post for drafts.",
    ].join(" "),
    inputSchema: inputSchema(fetchItemSchema),
  },
  {
    name: "get_comments",
    description: "Read a public discussion or a comment's replies. Set depth: 1 for direct replies, or direction: 'ancestors' to walk up from a comment. Select excerpt or body for text. Resume an individual comment's body with fetch.",
    inputSchema: inputSchema(commentsItemSchema),
  },
  {
    name: "get_links",
    description: "Follow public citations between LessWrong posts and comments. Defaults to outbound. Use inbound to find sources citing a ref. Continue even after an empty page with nextCursor.",
    inputSchema: inputSchema(linksItemSchema),
  },
] as const;

export function isResearchTool(name: string) {
  return publicTools.some(tool => tool.name === name);
}

export function registerResearchTools(server: McpServer, request: McpRequest) {
  for (const {name, description, inputSchema} of publicTools) {
    server.registerTool(name, {
      description,
      inputSchema,
      annotations: {readOnlyHint: true, openWorldHint: false},
    }, async ({items}) => {
      const results = await runResearchBatch(name, items, {...request, transport: "mcp", responseLimit: 512 * 1024});
      const structuredContent = {results};
      return {structuredContent, content: [{type: "text", text: JSON.stringify(structuredContent)}]};
    });
  }
}
