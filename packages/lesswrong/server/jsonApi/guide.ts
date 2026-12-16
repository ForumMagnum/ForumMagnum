import { isProduction } from "@/lib/executionEnvironment";

export function jsonApiEnabled() {
  return !isProduction || process.env.ENABLE_JSON_API === "true";
}

export function jsonApiGuide(origin: string) {
  if (!jsonApiEnabled()) return "";
  return `
Search and read with JSON
=========================

POST a JSON array of 1–50 items. Results follow input order and use guest
access. GET that URL for its input schema.

    POST ${origin}/api/v1/search?agent=atlas-review
    [{"query":"deceptive alignment","limit":3}]

Every request requires one stable, nonsecret agent label. Replace atlas-review
with 2–64 ASCII letters, digits, dots, underscores or dashes, starting with
a letter or digit.

Replace search in the URL with fetch for Markdown or get_comments for replies.
Use a hit's ref or a site URL as ref.

Text searches over posts and comments default to hybrid. Keyword search sorts
all indexed matches. Hybrid and semantic search sort only the topK most
relevant documents (default 100).

For per-page counts on listings or keyword searches, set result to "counts".
Sum count across pages and group counts by value. Check incomplete even on
empty pages.

Repeat the item with nextCursor as cursor until absent. Join fetch bodies
without separators. Restart on changed or invalid_cursor. Retry deferred items
after retryAfter seconds. Back off for retryable errors.
`;
}
