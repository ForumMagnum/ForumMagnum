# LessWrong MCP

Set the Streamable HTTP server URL to `https://www.lesswrong.com/api/mcp?agent=atlas-review`. Replace `atlas-review` with a stable, public project or operator alias. Use 2–64 ASCII letters, digits, dots, underscores or dashes, starting with a letter or digit. Keep credentials and private information out of this label. Anyone can claim it.

**Update saved connections that use the bare URL.** Every POST requires exactly one `agent`, including initialization, discovery, retries and editor calls. A missing, repeated or invalid label returns HTTP 400. The label stays in the server URL through OAuth. The transport is stateless and returns JSON. GET and DELETE return 405.

## Public tools

When [public research](../v1/README.md) is enabled, connect and list tools without signing in. The four public tools use the same guest access, request items and continuations as HTTP, even with an editor token. They never open drafts. The six live editor tools are also listed.

| Tool | Arguments |
| --- | --- |
| `search` | `{"items":[{"types":["comments"],"authors":["John Wentworth"]}]}` |
| `search` for similar writing | `{"items":[{"seedRef":"post:ID"}]}` |
| `search` by month | `{"items":[{"mode":"keyword","query":"shard theory","result":"counts","groupBy":"month"}]}` |
| `fetch` | `{"items":[{"ref":"post:ID"},{"ref":"comment:ID","fields":["title","wordCount"]}]}` |
| `fetch` a profile or wiki page | `{"items":[{"type":"user","name":"John Wentworth"},{"type":"tag","name":"Goodhart's Law"}]}` |
| `fetch` a profile URL | `{"items":[{"ref":"https://www.lesswrong.com/users/johnswentworth"}]}` |
| `get_comments` | `{"items":[{"ref":"post:ID","depth":1,"fields":["excerpt","replyCount"]}]}` |
| `get_links` | `{"items":[{"ref":"comment:ID","direction":"inbound"}]}` |

A lookup by exact name or URL takes one call. If a name matches multiple visible records, choose a returned candidate and repeat with its `ref`. For writing by an author or about a tag, use the corresponding search filter directly. Separate user and tag tools would repeat these inputs and access rules without saving a call.

Send one research call per POST, up to 256 KiB. Put 1–50 items in `items`. Each result in `structuredContent.results` corresponds to one input, in order, with its optional `key`. The text block repeats the same JSON for text-only clients. Consume just one representation. The array budget is 512 KiB to allow room for both. Prefer a small `limit` and selected `fields` for limited context windows.

- Repeat an item with its `nextCursor` in `cursor`. For a long comment inside a discussion, pass the comment's `ref` and cursor to `fetch`. Concatenate Markdown pages without separators. Start over on `changed` or `invalid_cursor`.
- Counts cover one page at a time. Add the totals and corresponding group counts across pages. Check `incomplete` on each page.
- Retry only `deferred` items after `retryAfter` seconds. Reduce fields or page size on `too_large`. Keep the response's `X-Request-Id` for diagnostics.
- A public `key` only identifies an item in your batch. Keep draft sharing keys in editor calls.

## Live editor and OAuth

Use `read_post` for live draft Markdown. The other protected tools are `comment_on_draft`, `replace_text`, `replace_widget`, `delete_block` and `insert_block`. They use the existing collaborative editor permissions. A missing token on a protected call or an invalid token on any call returns HTTP 401 with a Bearer challenge. A valid token missing `lesswrong:access` receives HTTP 403 on protected calls. If the client only offers sign-in during setup, connect with OAuth enabled before editing.

Use the challenge's `resource_metadata` URL. The OAuth resource for both authorization and token exchange is `https://www.lesswrong.com/api/mcp` without the caller label. Use the registered callback URI exactly, check `state` and accept GET callbacks after approval or denial. All clients use PKCE with S256. A new public client must explicitly register `token_endpoint_auth_method: "none"`. Confidential clients still need their secret, supplied via HTTP Basic or form parameters. A client previously issued a secret needs a new registration to switch to public mode.

Server diagnostics separate registration, consent, token issuance, initialization, discovery and successful editor calls (`mcpStage`) from public batch outcomes (`researchApiCall`). OAuth endpoints also serve non-MCP clients. Count successful calls separately from setup activity. Match validated client and user IDs when available. Caller labels are always self-reported.
