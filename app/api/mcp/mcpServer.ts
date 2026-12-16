import { researchApiEnabled } from "@/server/reading/guide";
import { registerResearchTools, researchInstructions, type McpRequest } from "./researchTools";
import { serverCaptureEvent } from "@/server/analytics/serverAnalyticsWriter";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import { z } from "zod";
import { mcpScope, OAuthError } from "@/server/oauth/oauthProvider";
import { computeContextFromUser } from "@/server/vulcan-lib/apollo-server/context";
import { runQuery } from "@/server/vulcan-lib/query";
import Users from "@/server/collections/users/collection";
import { insertCollabCommentThread } from "../agent/collabCommentThreads";
import { replaceTextInMainDoc } from "../agent/replaceText/route";
import { insertMarkdownBlock } from "../agent/insertBlock/route";
import { replaceWidgetInMainDoc } from "../agent/replaceWidget/route";
import { deleteMarkdownBlock } from "../agent/deleteBlock/route";
import { getLiveDraftMarkdown } from "../(markdown)/editorMarkdownUtils";
import { getHocuspocusToken } from "../agent/getHocuspocusToken";
import { deriveAgentAuthor } from "../agent/editorAgentUtil";
import { gql } from "@/lib/generated/gql-codegen";
import {
  commentOnDraftToolSchema,
  deleteBlockToolSchema,
  insertBlockToolSchema,
  replaceTextToolSchema,
  replaceWidgetToolSchema,
  validateReplaceWidgetExclusivity,
} from "../agent/toolSchemas";

const PostMetadataQuery = gql(`
  query McpPostMetadata($_id: String!) {
    post(selector: { _id: $_id }) {
      result {
        _id
        title
        draft
      }
    }
  }
`);

const editorTools = new Set(["read_post", "comment_on_draft", "replace_text", "replace_widget", "delete_block", "insert_block"]);

export function isEditorTool(name: string) {
  return editorTools.has(name);
}

async function contextFromAuth(authInfo: AuthInfo | undefined, request: McpRequest): Promise<ResolverContext> {
  if (!authInfo?.scopes.includes(mcpScope) || !request.userId) {
    throw new OAuthError("insufficient_scope", "Sign in to use the draft editor");
  }
  const user = await Users.findOne({ _id: request.userId });
  if (!user) throw new OAuthError("invalid_token", "User unavailable");
  return computeContextFromUser({ user, isSSR: false, forumType: request.forumType });
}

function editorSuccess(request: McpRequest, text: string) {
  const {forumType, requestId, agent, clientId, userId} = request;
  serverCaptureEvent("mcpStage", {forumType, requestId, agent, clientId, userId, stage: "editor", outcome: "ok"});
  return {content: [{type: "text" as const, text}]};
}

function toolError(message: string) {
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true,
  };
}

/**
 * Creates a fresh McpServer instance with all tools registered.
 * A new instance is needed per-request because McpServer.connect()
 * takes ownership of the transport and replaces its callbacks.
 */
function createMcpServer(request: McpRequest): McpServer {
  const research = researchApiEnabled();
  const server = new McpServer(
    {
      name: "LessWrong",
      version: "1.0.0",
    },
    {
      instructions: research ? researchInstructions : "Sign in to read and edit live LessWrong drafts.",
      capabilities: {
        tools: {},
      },
    },
  );

  if (research) registerResearchTools(server, request);

  server.registerTool(
    "read_post",
    {
      description: "Sign in to read the live collaborative draft of a LessWrong post in Markdown.",
      inputSchema: {
        postId: z.string().describe("The ID of the post to read"),
        key: z.string().optional().describe("Optional link-sharing key for collaborative draft access"),
        version: z.string().optional().describe("Content version to load, defaults to 'draft'"),
      },
      annotations: {
        openWorldHint: false,
        readOnlyHint: true
      },
    },
    async (args, extra) => {
      const context = await contextFromAuth(extra.authInfo, request);
      if (args.version && args.version !== "draft") {
        return {
          content: [{
            type: "text" as const,
            text: "Only version='draft' is supported when reading from live collaborative state.",
          }],
          isError: true,
        };
      }
      const token = await getHocuspocusToken(context, args.postId, args.key);
      if (!token) {
        return toolError("Unauthorized to access this post's draft");
      }

      const { data: postResultData } = await runQuery(PostMetadataQuery, { _id: args.postId }, context);

      const post = postResultData?.post?.result;

      if (!post) {
        return { content: [{ type: "text" as const, text: "Post not found or access denied" }], isError: true };
      }

      const markdown = await getLiveDraftMarkdown({ postId: args.postId, token, operationLabel: "McpReadPostDraft" });
      return editorSuccess(request, `# ${post.title}\n\npostId: ${post._id}\ndraft: ${post.draft}\n\n${markdown}`);
    },
  );

  server.registerTool(
    "comment_on_draft",
    {
      description: "Add a Google Docs-style comment to a post draft. If a quote is provided, the comment will be attached to the matching quoted text. If no quote is provided, the comment will be top-level. Both the quote and comment should be in markdown.",
      inputSchema: commentOnDraftToolSchema.shape,
      annotations: {
        openWorldHint: false,
        destructiveHint: false,
      },
    },
    async (args, extra) => {
      const context = await contextFromAuth(extra.authInfo, request);
      const token = await getHocuspocusToken(context, args.postId, args.key);
      if (!token) {
        return toolError("Unauthorized to access this post's draft");
      }

      const { authorId, authorName } = deriveAgentAuthor({ context, args: { agentName: args.agentName } });
      const threadQuote = args.quote ?? "(No quote provided)";

      const result = await insertCollabCommentThread({
        collectionName: "Posts",
        documentId: args.postId,
        token,
        comment: args.comment,
        quote: threadQuote,
        author: authorName,
        authorId,
      });

      return editorSuccess(request, JSON.stringify(result));
    },
  );

  server.registerTool(
    "replace_text",
    {
      description: "Replace text inside a post draft. The quote and replacement should be in markdown. Mode 'suggest' creates a tracked suggestion visible in the editor; mode 'edit' applies immediately.",
      inputSchema: replaceTextToolSchema.shape,
      annotations: {
        openWorldHint: false,
        destructiveHint: false,
      },
    },
    async (args, extra) => {
      const context = await contextFromAuth(extra.authInfo, request);
      const token = await getHocuspocusToken(context, args.postId, args.key);
      if (!token) {
        return toolError("Unauthorized to access this post's draft");
      }
      const { authorId, authorName } = deriveAgentAuthor({ context, args: { agentName: args.agentName } });

      const result = await replaceTextInMainDoc({
        postId: args.postId,
        token,
        quote: args.quote,
        replacement: args.replacement,
        mode: args.mode ?? "suggest",
        authorName,
        authorId,
      });

      return editorSuccess(request, JSON.stringify(result));
    },
  );

  server.registerTool(
    "replace_widget",
    {
      description: "Replace the HTML/JS content of an existing widget block in a post draft by widget ID. You can provide either full replacement content or a unified diff patch.",
      inputSchema: replaceWidgetToolSchema.shape,
      annotations: {
        openWorldHint: false,
        destructiveHint: false,
      },
    },
    async (args, extra) => {
      const context = await contextFromAuth(extra.authInfo, request);
      const token = await getHocuspocusToken(context, args.postId, args.key);
      if (!token) {
        return toolError("Unauthorized to access this post's draft");
      }
      const { authorId, authorName } = deriveAgentAuthor({ context, args: { agentName: args.agentName } });

      const exclusivityError = validateReplaceWidgetExclusivity(args);
      if (exclusivityError) {
        return toolError(exclusivityError);
      }

      const result = await replaceWidgetInMainDoc({
        postId: args.postId,
        token,
        widgetId: args.widgetId,
        replacement: args.replacement,
        unifiedDiff: args.unifiedDiff,
        mode: args.mode ?? "suggest",
        authorName,
        authorId,
      });

      return editorSuccess(request, JSON.stringify(result));
    },
  );

  server.registerTool(
    "delete_block",
    {
      description: "Delete a block from a post draft by matching the start of its markdown. Mode 'suggest' creates a deletion suggestion; mode 'edit' deletes immediately.",
      inputSchema: deleteBlockToolSchema.shape,
      annotations: {
        openWorldHint: false,
        destructiveHint: true,
      },
    },
    async (args, extra) => {
      const context = await contextFromAuth(extra.authInfo, request);
      const token = await getHocuspocusToken(context, args.postId, args.key);
      if (!token) {
        return toolError("Unauthorized to access this post's draft");
      }
      const { authorId, authorName } = deriveAgentAuthor({ context, args: { agentName: args.agentName } });

      const result = await deleteMarkdownBlock({
        ...args,
        token,
        authorName,
        authorId,
      });

      return editorSuccess(request, JSON.stringify(result));
    },
  );

  server.registerTool(
    "insert_block",
    {
      description: "Insert new blocks of text into a post draft. The location specifies where to insert relative to existing content. The markdown parameter is the content to insert.",
      inputSchema: insertBlockToolSchema.shape,
      annotations: {
        openWorldHint: false,
        destructiveHint: false,
      },
    },
    async (args, extra) => {
      const context = await contextFromAuth(extra.authInfo, request);
      const token = await getHocuspocusToken(context, args.postId, args.key);
      if (!token) {
        return toolError("Unauthorized to access this post's draft");
      }
      const { authorId, authorName } = deriveAgentAuthor({ context, args: { agentName: args.agentName } });

      const result = await insertMarkdownBlock({
        postId: args.postId,
        token,
        mode: args.mode ?? "suggest",
        location: args.location,
        markdown: args.markdown,
        authorName,
        authorId,
      });

      return editorSuccess(request, JSON.stringify(result));
    },
  );

  return server;
}

export { createMcpServer };
