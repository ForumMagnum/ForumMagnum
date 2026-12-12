import { PANGRAM_MAX_CHARS } from "@/lib/collections/automatedContentEvaluations/constants";
import { dataToMarkdown } from "@/server/editor/conversionUtils";
import { cheerioParse } from "@/server/utils/htmlUtil";

/**
 * Strip elements from HTML that should not be included in AI detection scoring.
 * This includes:
 * - LLM content blocks (`div.llm-content-block`): explicitly labeled as AI-generated
 * - Collapsible sections (`.detailsBlock`): our policy permits AI content in collapsible sections
 * - Iframe widgets (`iframe[data-lexical-iframe-widget]`): contain code/HTML, not prose
 * - Code blocks (`.code-block`): contain code, not prose
 */
function stripExcludedContentForAIDetection(html: string): string {
  const $ = cheerioParse(html);
  $('div.llm-content-block').remove();
  $('.detailsBlock').remove();
  $('iframe[data-lexical-iframe-widget]').remove();
  $('.code-block').remove();
  return $.html();
}

export function getAIDetectionText(revision: Pick<DbRevision, "html">): string {
  const html = stripExcludedContentForAIDetection(revision.html ?? "");
  return dataToMarkdown(html, "html").slice(0, PANGRAM_MAX_CHARS);
}
