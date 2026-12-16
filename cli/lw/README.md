# lw

A standalone Node client for the [LessWrong research API](../../app/api/v1/README.md). All requests use guest access. The CLI sends no login credentials or cookies.

## Run locally

Use Node 24.13 or newer. From the repository root, run `node cli/lw/src/lw.js --help` directly or install the executable from a local tarball.

```sh
cd cli/lw
packdir=$(mktemp -d)
archive=$(npm pack --silent --pack-destination "$packdir")
npm install --global "$packdir/$archive"
export LW_AGENT=atlas-review
export LW_BASE_URL=http://localhost:3000
lw search '"deceptive alignment"' --mode keyword --limit 3
```

Choose your own stable, nonsecret project label. Set `LW_AGENT` in your shell profile or pass `--agent NAME` after the command. Use 2–64 ASCII letters, digits, dots, underscores or dashes, starting with a letter or digit. Keep identifying details and search terms out of the label. `--base-url` overrides `LW_BASE_URL`. The default origin is `https://www.lesswrong.com`. Use a local server while the API is in development.

## Read and follow references

```sh
lw search --author 'John Wentworth' --types comments --sort oldest --fields ref,postedAt
lw search --tag 'Interpretability' --published-after 2025-01-01 --karma-above 100 --af
lw search 'oversight' --mode semantic --top-k 200 --limit 50 --all --jsonl
lw search --seed-ref post:ID --fields ref,match
lw fetch post:ID comment:ID --fields title,wordCount,karma
lw fetch comment:ID --all
lw comments post:ID --depth 1 --order new --fields excerpt,replyCount
lw comments comment:ID --direction ancestors --fields parentRef,body
lw links post:ID --direction inbound --all
lw user 'John Wentworth'
lw tag --slug interpretability --fields name,body
lw count '"shard theory"' --types posts --group-by month
```

Replace example IDs with a returned `ref` or supported URL. Omit search text to list documents. Free text defaults to hybrid search. Use `--mode keyword` for word or phrase searches. Repeat `--author` and `--tag` to supply multiple values. `--tag-match all` requires all listed tags. Date intervals include the start and exclude the end. For a negative threshold, use `--karma-above=-10`.

`user` and `tag` accept an exact name, typed reference, URL or `--slug`. By default they also request recent posts and comments. Select compact fields with `--fields` or ask for a specific list with `--include recentPosts` or `--include recentComments`. On ambiguity, choose a typed reference from the candidates. Use `search --types users,tags,sequences QUERY` to discover names.

### Paging

The default is one API page. Repeat the command with `--cursor TOKEN` from `nextCursor`, or use `--all` to follow every top-level page, including empty link pages. `--limit` sets results per page (up to 50). Check `incomplete` even when no hits remain. Semantic and hybrid searches page only through their ranked selection. `--top-k` sets its size.

- `fetch --all` joins Markdown chunks without separators. If the revision changes, the CLI discards partial text. Start again after `changed` or `invalid_cursor`.
- A comment's own continuation belongs to `lw fetch comment:ID --cursor TOKEN --all`. A discussion page cursor belongs to `comments`. For a profile or wiki list, continue with `search --author user:ID` or `search --tag tag:ID`, the corresponding `--types posts` or `--types comments`, and `--cursor TOKEN`.
- `count` uses keyword search, sums all scan pages and marks the total incomplete if any page was incomplete. Use `--group-by year|month|author|tag`. For just one raw scan page, use `--page`. Starting from a cursor counts only the remainder.

## Batch and pipe

Provide a JSON array of API inputs in `queries.json`. Each object can include its own `key`, fields and filters. Item values override command flags.

```json
[
  {"key":"phrase","mode":"keyword","query":"\"deceptive alignment\""},
  {"key":"idea","mode":"semantic","query":"acting aligned until oversight ends"}
]
```

```sh
lw search --batch queries.json --jsonl > hits.jsonl
jq -r 'select(.status == "ok") | .hits[] | .ref' hits.jsonl > selected-ids.txt
lw fetch --stdin --all --jsonl < selected-ids.txt > sources.jsonl
```

Replace the middle command with your own selection logic. `--stdin` reads one JSON object, bare query or reference per line and sends up to 50 items or 256 KiB per batch. Piped output defaults to JSON Lines. Each line is one API outcome with its key, failure or continuation. `--json` streams a single array. With `--all`, pages for each input stay together. A failed item yields a nonzero exit even when other items succeed.

Diagnostics go to stderr. `--verbose` includes the caller, run ID and request IDs. Requests run one batch at a time. The CLI retries only deferred and retryable items, or a transient HTTP failure of the entire pending batch, up to three times. It honors `retryAfter` and `Retry-After`. A delay over 60 seconds returns the failure for the caller to handle.

## Export and resume

```sh
lw export --author 'John Wentworth' --output writing.jsonl
lw export --output writing.jsonl --resume
```

Omit filters for a broad export. For a text query over all indexed matches, pass `--mode keyword`. The CLI searches for references and fetches the current documents in batches. `--fields` controls the saved fields. Each success occupies one line and keeps its reference and revision. Stdout carries a summary. A `partial` summary and nonzero exit report unavailable records or incomplete search coverage.

The first run requires new files. Keep the output and its `.checkpoint.jsonl` sidecar together, with one writer and no manual edits. The sidecar stores the selection, site, caller, output identity, committed byte offsets, cursors, completed references and revisions, and failed references.

Resume with the same site and caller. The CLI restores the saved selection, trims uncommitted tails and skips completed references. If a fetch fails partway through a page, the error summary lists the `pending` references. Resume retries those directly before following the next search cursor. An expired search cursor restarts the listing once. Unavailable records stay recorded as gaps. The corpus can change during a run. Start a new export to refresh earlier revisions or change invalid options.

## Development

`npm test` packs the client, installs it offline outside the repository and runs it against a disposable loopback server. The executable needs no external packages. With repository dependencies installed, run `npm run generate` here after changes to the [input schemas](../../packages/lesswrong/lib/researchApi.ts). CI checks the generated flag types and tests the installed package.
