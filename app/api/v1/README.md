# Research API in development

Use `search` and `fetch` to read public LessWrong posts, comments, profiles, wiki pages and sequences. Follow conversations and citations on posts and comments with `get_comments` and `get_links`. Send a JSON array of 1–50 items to `POST /api/v1/{operation}?agent=atlas-review`. Supply one stable, nonsecret `agent` label on every request, including retries. Use 2–64 ASCII letters, digits, dots, underscores or dashes, starting with a letter or digit. Choose a name that helps an operator identify the project. The label is self-reported. Reads always use guest access.

Use GET on the same named URL for its JSON input schema, for example `GET /api/v1/search?agent=atlas-review`. See `/api/SKILL.md` or `/api/` for the site guide. The schema describes fields and ranges. The combinations below are checked separately for each item.

## Search and open a result

Run this against a local server with populated development indexes. The client chooses how to combine results.

```python
import json
import urllib.request

def lw(operation, items):
    url = f"http://localhost:3000/api/v1/{operation}?agent=atlas-review"
    request = urllib.request.Request(url, data=json.dumps(items).encode(),
                                     headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)

phrase, idea = lw("search", [
    {"mode": "keyword", "query": '"deceptive alignment"'},
    {"mode": "semantic", "query": "acting aligned until oversight ends"}
])
for page in (phrase, idea):
    if page["status"] != "ok":
        raise RuntimeError(page)
    if page["incomplete"]:
        print("Coverage is incomplete")
refs = {hit["ref"] for hit in idea["hits"]}
shared = [hit["ref"] for hit in phrase["hits"] if hit["ref"] in refs]
if shared:
    print(lw("fetch", [{"ref": ref} for ref in shared]))
```

This intersects only the first pages. For a deeper search, repeat each item with its `nextCursor` in `cursor`. Save the evidence per query and deduplicate by `ref` if the corpus changes.

## Search

| Input | Behavior |
| --- | --- |
| `query` | Omit for a listing, sorted newest first. Free text over posts and comments defaults to hybrid search, sorted by relevance. |
| `mode` | `keyword` searches words and quoted phrases across each post or comment. `semantic` uses the best matching chunk of each source. `hybrid` combines document ranks by reciprocal rank fusion. |
| `types` | Defaults to both `posts` and `comments`. Search for names and titles separately with `users`, `tags` and `sequences`. |
| `seedRef` | Use a public post or comment reference or URL in place of `query`. Semantic mode only. |
| `result` | Defaults to `hits`. Use `counts` for listings and keyword queries. |
| `authors`, `tags` | Arrays of exact names, slugs, typed references or profile and wiki URLs. `tagMatch` accepts `any` or `all`. |
| `publishedAfter`, `publishedBefore` | ISO dates or timestamps. The lower bound is inclusive and the upper bound exclusive. Calendar dates begin at midnight UTC. |
| `karmaAbove`, `af` | Strictly greater than the supplied visible score. `af: true` restricts the population to Alignment Forum material. |
| `sort` | `relevance` for text, `oldest`, `newest` or `karma`. Keyword search orders the indexed matches. Semantic and hybrid search rank up to `topK` distinct sources first, then sort the selection. |
| `topK`, `limit` | Semantic and hybrid retrieval default to 100 documents, up to 2,000. Hit pages default to 10, up to 50. |
| `fields` | Request `["ref"]` to work with IDs or `["ref", "match"]` for evidence. Defaults include title, URL, byline, visible karma, date, word count, relationships and an excerpt when available. |

A successful search has `hits` or `count`, plus `mode`, `coverage` (`indexed` or `top_k`), `incomplete` and optionally `nextCursor`. Read `incomplete` before interpreting an empty result. Index lag, candidate limits and partial embedding coverage can affect recall. Pagination re-runs the query against current data.

For a similarity search such as `{"seedRef":"comment:ID","publishedBefore":"2018-01-01"}`, filters apply to the results. The server averages the source’s current indexed chunk vectors and excludes the source itself. Missing, inaccessible, textless or unindexed seeds return `unavailable`. No query embedding is requested. A cursor is bound to the seed’s identity and revision.

### Count documents

```python
item = {"query": '"shard theory"', "mode": "keyword", "result": "counts", "groupBy": "year"}
total, by_year, incomplete = 0, {}, False
while True:
    page, = lw("search", [item])
    if page["status"] != "ok":
        raise RuntimeError(page)
    total += page["count"]
    incomplete |= page["incomplete"]
    for group in page["groups"]:
        year = group["value"]
        by_year[year] = by_year.get(year, 0) + group["count"]
    if not page.get("nextCursor"):
        break
    item["cursor"] = page["nextCursor"]
print(total, by_year, incomplete)
```

Each page counts up to 500 verified matches by default. Supply a smaller `limit` of 1–50 to reduce the work per page. Sum across pages. Omit `groupBy` for a plain count. A document counts once overall and once per applicable `year`, `month` (UTC), `author` (public user ref) or `tag` (public tag ref). Coauthors and multiple tags can make the sum of groups exceed the total. An anonymous document can have no author group. A reply inherits the post’s tags and a wiki comment belongs to its own tag.

Counts use the same visible indexed matches as hits, without excerpts. A skipped stale hit or a scan limit sets `incomplete`. A long run of stale entries can exhaust the scan budget without a safe cursor. Narrow the time interval and retry. Missing index entries cannot be detected. Results may change during a scan. Counts reject `fields`, `sort`, `topK`, semantic and hybrid retrieval.

### Find a name or title

Use `{"types":["users","tags","sequences"],"query":"decision theory"}` to search public display names, tag and wiki names, and sequence titles. Select any subset of these types. The query is required. Keyword matching uses lowercase tokens, with double quotes for phrases, and returns results in relevance order. Writing types, writing filters, grouping and other modes are invalid here. Use `result: "counts"` for a total. Profiles opted out of the people directory stay out of discovery.

## Fetch

```json
[
  {"ref":"comment:ID"},
  {"ref":"post:ID","fields":["title","wordCount"]},
  {"type":"tag","name":"Goodhart's Law"},
  {"type":"user","slug":"johnswentworth","include":["recentPosts","recentComments"]},
  {"ref":"sequence:ID"}
]
```

Set `ref` to a typed ID (`post`, `comment`, `user`, `tag` or `sequence`) or a compatible site URL. Canonical links and their Markdown equivalents work, including `/api/user/SLUG`, `/api/tag/SLUG` and `/api/sequence/ID`. Alternatively, pair `type` with an exact `name` (display name, wiki name, post or sequence title) or a `slug` (user, tag or post). Comments require a ref or URL. Resolve duplicate names by selecting a ref from the public `candidates` in an `ambiguous` result. If more than 100 candidates need checking, use a typed ID or narrow the filter list.

A successful result always includes `ref`. For profiles, wiki pages and sequences the fields are `ref`, `url`, `title`, `revision` and, in fetch, `body` (biography, wiki description or sequence introduction, empty if absent). Profiles and wiki pages also provide `name` and `slug`. See the [input schemas](../../../packages/lesswrong/lib/researchApi.ts) for writing fields.

Users and tags support `include` with `recentPosts`, `recentComments` or both. Each list is a search page. Continue it via `search` with its cursor, `types: ["posts"]` or `["comments"]` and `authors: ["user:ID"]` or `tags: ["tag:ID"]`. Use the default newest order.

The default `body` is Markdown. Concatenate successive pages without separators. If a read returns `changed`, discard the partial text and start again. Cursors expire after an hour. On `invalid_cursor` restart the item. Visibility is checked on every request.

## Follow a discussion

Use a post or comment reference from search. Here the client chooses a thread with replies and reads one level deeper.

```python
if phrase["hits"]:
    page, = lw("get_comments", [{
        "ref": phrase["hits"][0]["ref"], "depth": 1,
        "fields": ["excerpt", "replyCount", "wordCount"]
    }])
    if page["status"] != "ok":
        raise RuntimeError(page)
    for comment in page["comments"]:
        if comment["replyCount"]:
            replies, = lw("get_comments", [{
                "ref": comment["ref"], "depth": 1, "order": "old", "fields": ["parentRef", "body"]
            }])
            print(replies)
            break
```

Omit `depth` for the entire discussion or the subtree below a comment. The starting comment is excluded. `order` defaults to `depth_first` with `siblingOrder` of `top`. Choose `top`, `new` or `old` for either the sibling order or a flat ordering of the whole selection. Hidden karma sorts last. For a comment, set `direction` to `ancestors` to walk up the thread. Ancestors are nearest first and stop at an inaccessible parent. A visible reply with an inaccessible parent has `parentRef: "unavailable"`.

The default returns metadata with `replyCount`, the number of visible direct replies across all pages. Request `excerpt` for up to 500 characters of Markdown or `body` to read the comment. Send the page's `nextCursor` to `get_comments` and an individual comment's `nextCursor` to `fetch` with that comment's `ref`. Both operations recheck access. Comments marked unreviewed are hidden unless they date from on or before the site's configured review cutoff.

## Follow citations

`POST /api/v1/get_links?agent=atlas-review` accepts `[{"ref":"post:ID"},{"ref":"comment:ID","direction":"inbound"}]`. Each result has a `links` array of `{sourceRef, targetRef}` pairs. Outbound is the default. The API checks both ends and returns each pair once. A link to a comment counts as a citation of that comment. Reply relationships come from `get_comments`. External URLs and self-links are excluded.

Inbound traversal finds candidate sources via the site's pingback index and verifies the exact destination in the current text. Historical coverage depends on the last rebuild. It scans up to 100 candidate sources per page. Follow `nextCursor` even after an empty page. Both traversal operations accept `limit` (default 10, maximum 50) and `cursor`. On a changing discussion or link graph, deduplicate by reference or pair.

## Failures and limits

A malformed batch, an invalid label or a request over 256 KiB gets HTTP 400. Accepted batches return HTTP 200 with one result per input in order, echoing optional `key`. Handle an `invalid` item independently. Use typed IDs to disambiguate `ambiguous` results. `unavailable` covers missing and inaccessible documents. An empty semantic index also returns `unavailable` with guidance.

A `too_large` item exceeded the response size, the 10,000-row discussion scan or the limit of 500 distinct candidate destinations per source. Reduce `limit`, choose fewer fields, select a smaller thread or use `fetch` to inspect a link-heavy source.

The handler starts up to five items at a time and stops scheduling after 15 seconds or about 3 MiB of results. Retry only `deferred` items after `retryAfter` seconds. Use bounded backoff for retryable `timeout` and `error` results. Retain `X-Request-Id` when reporting a problem.

For a series of calls, you can supply a nonsecret `X-Run-Id` using the same character and length rules as `agent`. Reuse it for retries. Send `X-Retry-Attempt: 1` on the first retry and increment for each subsequent attempt. Avoid putting user data in either identifier.

## Local verification and rollout

Run `npm run integration -- --runInBand reading/` for temporary Postgres with pgvector and deterministic test embeddings. To include the lexical and hybrid tests set `TEST_RESEARCH_ELASTIC_PORT` to the port of an empty, disposable Elasticsearch node on loopback. The tests create and remove their own indexes.

### Research embeddings

The migration creates an empty private pgvector table. Existing recommendation tables are unchanged. The [indexer](../../../packages/lesswrong/server/search/researchEmbeddings.ts) sends body text to Voyage without adding bylines or parent titles. Submitted posts and comments can be embedded while awaiting review or after rejection. Private drafts, scheduled posts before publication, unlisted posts, posts restricted to logged-in or established accounts and replies on those posts are excluded. Search applies current guest access and moderation rules before ranking vector matches and checks the source again before returning it. Approval reuses any existing embedding. If a submitted post still points to a revision marked as a draft, indexing waits for the site to publish that revision.

Preview missing work on a development database with the migration applied. These calls count up to 100 pending documents of each type without provider requests or writes.

```sh
npm run repl -- dev lw packages/lesswrong/server/search/researchEmbeddings.ts 'backfillResearchEmbeddings("post", {limit: 100})'
npm run repl -- dev lw packages/lesswrong/server/search/researchEmbeddings.ts 'backfillResearchEmbeddings("comment", {limit: 100})'
```

Omit `limit` to scan all pending documents. An explicit `dryRun: false` writes to the database and uses paid Voyage capacity. The backfill processes one batch at a time by default. Set `concurrency` to overlap batches if the database and provider have spare capacity. Each batch rechecks the current revisions and saves its chunks in a transaction. Rerun the same command after an interruption to pick up pending documents, including any that changed during indexing. An unchanged text input can reuse its vectors. Textless revisions get a completion marker that never matches a search.

Set `ENABLE_RESEARCH_INDEXING=true` to update on creation, edits and scheduled publication. This also enables repair in the existing daily embedding job, capped at 32 pending posts and 32 pending comments per run. Manual backfills work independently of this flag.

### Rollout checks

Apply the research table and pingback migrations before starting writers. On an isolated preview, verify the provider model, missing and stale revision counts, and representative searches before and after editing, hiding and deleting a source. Check the database has room for table, indexes, WAL and rollback. Check provider capacity separately.

The comment pingback migration adds a GIN index. Before relying on historical inbound links, run `recomputePingbacks` for posts and comments on development data and verify the results. The rebuild checks that the source revision is still current before writing.

For each existing Elasticsearch alias, record its backing index. Use [buildIndex](../../../packages/lesswrong/server/scripts/elastic.ts) with `"Posts"` and `"Comments"` to export from Postgres. Reindexing the old documents alone preserves old scores and lacks revision IDs. With a fresh cluster, use `configureIndex` first to create the empty alias, then populate it. Check counts and samples, including hidden and negative scores, on the replacement indexes. Verify all five collections. Coordinate compatible website readers, writers and `switchIndex(collection, target)` before enabling research. Check both catch-up passes and compare post-switch updates and removals with Postgres.

Production builds keep all four routes off unless `ENABLE_RESEARCH_API=true`. Semantic and hybrid results report incomplete coverage until `RESEARCH_EMBEDDINGS_READY=true`. Verify coverage and ongoing updates first. The current pgvector query uses exact distances as a correctness baseline. Check representative load, caller diagnostics and existing firewall rules before opening the endpoints. Request bounds apply independently to each batch. Shared rate limiting across API instances is deferred.

Keep the previous application, index targets and vector data available for recovery. If visibility regresses, stop affected reads immediately. The public route flag leaves the website and in-process readers active. Pause indexing and any manual jobs independently. Restore compatible readers, writers and aliases, recheck access and catch-up, and bump `cursorVersion` in [cursor.ts](../../../packages/lesswrong/server/reading/cursor.ts) when changing incompatible ranking or paging semantics. Wait to remove old data until rollback is no longer needed.

### Staff diagnostics

Use a staff read-only analytics connection and [usage.sql](usage.sql) for a bounded UTC interval.

```sh
psql -v ON_ERROR_STOP=1 -v detail=caller \
  -v start_at='2026-12-15T00:00:00Z' -v end_at='2026-12-16T00:00:00Z' \
  -f app/api/v1/usage.sql
```

Use `detail=run` or `detail=request` to investigate a spike. Labels and run IDs are self-reported. Verified user and OAuth client IDs are separate, and anonymous calls can have neither. Backend milliseconds sum work across concurrent operations and can exceed elapsed time. Bytes measure the result array before transport framing. Retry counts depend on the client header. Inspect the `researchApiCall` event for individual outcomes and backend call counts. It contains no item keys, query text, document bodies or credentials. Analytics can drop events under load. Check edge logs for requests that never reached the handler.
