import { getStoredOriginalContentsForRevision } from "@/lib/collections/revisions/helpers";
import { rewritePostLinksForAgentMarkdown } from "@/server/markdownApi/markdownLinks";
import { truncateMarkdown } from "@/server/markdownApi/markdownTruncation";
import { dataToMarkdown } from "./conversionUtils";

export async function getRevisionMarkdown(revision: DbRevision, context: ResolverContext) {
  const contents = await getStoredOriginalContentsForRevision(revision, context);
  return contents ? dataToMarkdown(contents.data, contents.type) : null;
}

export async function getAgentMarkdown(revision: DbRevision, context: ResolverContext, excerpt = false) {
  const markdown = await getRevisionMarkdown(revision, context);
  if (markdown === null) return null;
  return rewritePostLinksForAgentMarkdown(excerpt ? truncateMarkdown(markdown, 1000) : markdown, context);
}
