import { isProduction } from "@/lib/executionEnvironment";

export function researchApiEnabled() {
  return !isProduction || process.env.ENABLE_RESEARCH_API === "true";
}

export function researchGuide(origin: string) {
  if (!researchApiEnabled()) return "";
  return `
Public research with JSON
=========================

Send 1–50 items in a JSON array to POST ${origin}/api/v1/{operation}?agent=atlas-review.
Replace atlas-review with a stable, nonsecret project label of 2–64 ASCII letters, digits,
dots, underscores or dashes starting with a letter or digit. Use GET on the same
URL for the input schema. Each response has one outcome per item in order, with
the optional key echoed. All reads use guest access.

    POST /api/v1/search?agent=atlas-review
    [{"query":"deceptive alignment","types":["comments"],"limit":3}]
    POST /api/v1/fetch?agent=atlas-review
    [{"ref":"comment:ID"},{"type":"user","name":"John Wentworth"}]
    POST /api/v1/get_comments?agent=atlas-review
    [{"ref":"comment:ID","direction":"ancestors"}]
    POST /api/v1/get_links?agent=atlas-review
    [{"ref":"comment:ID","direction":"inbound"}]

Use a returned ref in place of comment:ID. Search by author or tag name directly
with authors or tags. Omit query for a listing. Text defaults to hybrid search
over posts and comments. Use mode "keyword" to enumerate indexed matches or
result "counts" with mode "keyword" to count them. Sum counts over pages.
Check incomplete even on an empty page. For profiles, wiki pages or sequences,
search by name with types ["users","tags","sequences"].

For local JSON Lines downloads use lw export. See the
[CLI installation instructions](https://github.com/ForumMagnum/ForumMagnum/blob/master/cli/lw/README.md#run-locally).

Repeat an item with nextCursor in cursor. Join successive fetch bodies without
separators. Restart on changed or invalid_cursor. Retry only deferred items after
retryAfter seconds and back off for retryable errors. Save X-Request-Id for reports.
`;
}
