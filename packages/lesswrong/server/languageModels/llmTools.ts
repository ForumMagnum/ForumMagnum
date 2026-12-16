import { randomUUID } from "node:crypto";
import { gateway, tool, type ToolSet } from "ai";
import { z } from "zod";
import type { ForumTypeString } from "@/lib/instanceSettings";
import { parseDocumentUrl } from "@/lib/routeChecks/documentUrl";
import { getSiteUrl } from "@/lib/vulcan-lib/utils";
import { runResearchBatch } from "@/server/reading/http";

const cursor = z.string().min(1).max(2048).optional().describe("Continue the same request with the returned nextCursor");
const searchTypes = z.enum(["posts", "comments", "tags", "users", "sequences"]);
const searchLessWrongInputSchema = z.object({
  query: z.string(),
  type: searchTypes.optional().describe("Limit to one type. For continuation, pass the result key as type."),
  cursor,
}).refine(input => !input.cursor || input.type, "Choose the type whose results to continue");

const semanticSearchLessWrongInputSchema = z.object({
  query: z.string(),
  type: z.enum(["posts", "comments"]),
  cursor,
});

const readLessWrongInputSchema = z.object({
  url: z.string().optional().describe("LessWrong URL or path"),
  ref: z.string().optional().describe("Document reference, e.g. post:ID or comment:ID"),
  comments: z.boolean().optional().describe("List discussion excerpts and references below a post or comment"),
  cursor,
}).refine(input => (input.url === undefined) !== (input.ref === undefined), "Supply a URL or a reference");

interface ModelCaller {
  forumType: ForumTypeString
  runId: string
}

function modelRequest(caller: ModelCaller, signal?: AbortSignal) {
  return {...caller, requestId: randomUUID(), agent: "onsite-model", transport: "model", signal} as const;
}

async function readLessWrong(input: z.infer<typeof readLessWrongInputSchema>, caller: ModelCaller, signal?: AbortSignal) {
  const ref = input.ref ?? input.url;
  if (!ref) throw new Error("Supply a URL or a reference");
  const url = parseDocumentUrl(ref, "read", getSiteUrl(caller.forumType));
  const request = modelRequest(caller, signal);
  const item = {ref, cursor: input.cursor};
  if (input.comments || url?.commentsList) {
    const fields = ["url", "byline", "postedAt", "karma", "parentRef", "replyCount", "excerpt"];
    const [page] = await runResearchBatch("get_comments", [{...item, fields}], request);
    return JSON.stringify(page);
  }
  const [page] = await runResearchBatch("fetch", [item], request);
  return JSON.stringify(page);
}

export function getLlmTools(forumType: ForumTypeString, runId: string) {
  const caller = {forumType, runId};
  return {
    parallel_search: gateway.tools.parallelSearch(),
    browserbase_fetch: gateway.tools.browserbaseFetch({ format: "markdown" }),
    searchLessWrong: tool({
      description: "Keyword search of public LessWrong writing, wiki pages, users and sequences. Open a result with readLessWrong. Continue one type at a time.",
      inputSchema: searchLessWrongInputSchema,
      execute: async ({query, type, cursor}, {abortSignal}) => {
        const types = type ? [type] : searchTypes.options;
        const items = types.map(key => ({key, query, mode: "keyword", types: [key], cursor}));
        return JSON.stringify(await runResearchBatch("search", items, modelRequest(caller, abortSignal)));
      },
    }),
    semanticSearchLessWrong: tool({
      description: "Search public LessWrong posts or comments by meaning. Check incomplete for coverage gaps.",
      inputSchema: semanticSearchLessWrongInputSchema,
      execute: async ({query, type, cursor}, {abortSignal}) => {
        const item = {query, mode: "semantic", types: [type], cursor};
        const [page] = await runResearchBatch("search", [item], modelRequest(caller, abortSignal));
        return JSON.stringify(page);
      },
    }),
    readLessWrong: tool({
      description: "Read a public LessWrong post, comment, profile, wiki page or sequence as Markdown, or list a discussion. Pass url or ref. Repeat the same input with cursor set to nextCursor for more. Open any excerpt by ref. Use this for LessWrong pages.",
      inputSchema: readLessWrongInputSchema,
      execute: (input, {abortSignal}) => readLessWrong(input, caller, abortSignal),
    }),
  } satisfies ToolSet;
}
