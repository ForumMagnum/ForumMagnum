import { isProduction } from "@/lib/executionEnvironment";

export function researchApiEnabled() {
  return !isProduction || process.env.ENABLE_RESEARCH_API === "true";
}

export function researchGuide(origin: string) {
  if (!researchApiEnabled()) return "";
  return `
Search and read with JSON
=========================

POST a JSON array of 1–50 items to ${origin}/api/v1/{operation}?agent=atlas-review.
GET the same URL for its input schema. Every request needs one agent label.
Replace atlas-review with a stable, nonsecret project name of 2–64 ASCII letters,
digits, dots, underscores or dashes starting with a letter or digit. All reads
use guest access. The response array preserves item order and echoes optional key.

    POST /api/v1/search?agent=atlas-review
    [{"query":"deceptive alignment","mode":"keyword","limit":3,"fields":["ref","match"]}]

On status "ok", each entry in hits has a ref and may include match.excerpt.
Replace post:ID below with a hit's ref, including its post: or comment: prefix.
The optional fields list selects what to return. Omit it to fetch the Markdown
body and metadata together.

    POST /api/v1/fetch?agent=atlas-review
    [{"ref":"post:ID","fields":["url","body"]}]
    POST /api/v1/get_comments?agent=atlas-review
    [{"ref":"post:ID","direction":"replies","depth":1,"fields":["excerpt","replyCount"]}]
    POST /api/v1/get_links?agent=atlas-review
    [{"ref":"post:ID","direction":"inbound"}]

Omit depth to follow all replies. From a comment, use direction "ancestors"
to walk up the thread. Inbound links cite the chosen source. The default
"outbound" follows its citations. Fetch also accepts a site URL as ref or
a type and exact name such as {"type":"user","name":"John Wentworth"}.

Search defaults to posts and comments. Filter with authors or tags arrays of
names or refs. Omit query for a newest-first listing. Keyword search sorts
all indexed matches. Hybrid (the text default) and semantic search first
select the topK most relevant documents (default 100, maximum 2000), then
apply sort ("relevance", "newest", "oldest" or "karma") within that set.
Use seedRef instead of query for documents similar to a post or comment.

For listings or mode "keyword", set result to "counts" without fields, sort
or topK. Sum count across pages and, if using groupBy, sum each group's
count by value. Follow nextCursor until absent. Indexes can lag or skip matches.
Check incomplete even on an empty page. For profiles, wiki pages or sequences,
search by name with types ["users","tags","sequences"].

Repeat an item with nextCursor in cursor. Join successive fetch bodies without
separators. Restart on changed or invalid_cursor. Retry only deferred items after
retryAfter seconds and back off for retryable errors. Save X-Request-Id for reports.
`;
}
