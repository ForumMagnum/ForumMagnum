import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import { NextRequest } from "next/server";
import { CENTRAL_COLUMN_WIDTH } from "@/components/posts/PostsPage/constants";
import {
  IFRAME_WIDGET_FLOAT_WIDTHS,
  IFRAME_WIDGET_WIDTHS,
  getFloatedWidgetWidthInWideColumn,
  getMinColumnWidthToFloat,
} from "@/lib/lexical/iframeWidgetLayout";

const widgetWidths = IFRAME_WIDGET_WIDTHS.join("|");
const floatWidths = IFRAME_WIDGET_FLOAT_WIDTHS.join(", ").replace(/, (\d+)$/, " or $1");
const floatThresholds = IFRAME_WIDGET_FLOAT_WIDTHS
  .map((width) => `width ${width}: a column of ${getMinColumnWidthToFloat(width)}px or more`)
  .join("; ");
const floatDesktopWidths = IFRAME_WIDGET_FLOAT_WIDTHS
  .map((width) => `width ${width}: ${getFloatedWidgetWidthInWideColumn(width)}px`)
  .join("; ");

export const markdownApiDocumentationMarkdown = (urlPrefix: string) => `---
name: lesswrong
version: 2.0.0
description: APIs for reading content on LessWrong, and helping users edit posts they share with an agent.
homepage: https://www.lesswrong.com
---
LessWrong: A site dedicated to improving the art of rationality
===============================================================

Most pages on LessWrong have an HTML version and a Markdown version. Routes
starting with /api/ are either Markdown or JSON. For routes not starting with
/api, you can control which version you get with the Accept header or with a
query parameter ?format=markdown, eg:

    curl -H "Accept: text/markdown" ${urlPrefix}
    curl ${urlPrefix}/?format=markdown

The Markdown versions of pages are designed to be more AI-agent-friendly than
the HTML versions. If your "Accept" header is "text/markdown", you will only
get Markdown pages (pages that don't have a markdown version will return a 406
status code with a message.) If your "Accept" header is "*/*",

Finding content to read:
 * /api/home
 * /api/latest
 * /api/recent
 * /api/curated
 * /api/search (docs when no query, results with ?search=...)
 * /api/community (?lat=..&lng=.. for nearby in-person events)
 * Add ?limit=n to list routes (max 100)
Reading posts:
 * /api/post/[id]
 * /api/events/[id]
 * /api/events/[id]/[slug]
 * /api/rationality/[slug]
 * /api/codex/[slug]
 * /api/hpmor/[slug]
 * /api/about
 * /api/faq
 * /api/contact
 * Add ?compact=1 on post route to omit some heavy media/math/table content
Post comments:
 * /api/post/[id]/comments
 * /api/post/[id]/comments/[commentId]
 * comments route supports ?sort=top|new|old, ?limit=n, ?includeReactionUsers=1
Reading tags:
 * /api/tag/[slug]
Reading users:
 * /api/user/[slug]
Reading sequences:
 * /api/sequence/[id]
 * /api/sequence/[id]/post/[postId]
Reading collections:
 * /api/rationality
 * /api/codex
 * /api/hpmor
Testing network access:
 * /api/agent/ping (GET/POST/PUT/DELETE/PATCH/OPTIONS/HEAD)

GraphQL search
==============

POST JSON to ${urlPrefix}/graphql with a query string in the "query" field.
This query finds posts and wiki pages together and requests just enough to cite them.

    { search(query: "decision theory", types: [Posts, Tags], limit: 5) {
        keyword { rank snippet post { _id title pageUrl } tag { _id name slug } }
    } }

Omit types to include Comments, Users and Sequences too. Filter with authorIds,
tagIds, publishedAfter or publishedBefore (e.g. "2020-01-01T00:00:00.000Z").
For Comments, tagIds includes both replies on tagged posts and discussion
on the wiki page itself.

Each ranking supports limit (1–100, default 10) and a zero-based offset
(0–299, default 0). Only the first 300 results per ranking are available.
The final page can be shorter, including after visibility checks.

Search returns a limited set of public fields. When an author is hidden or
their account was deleted, userId, author and user are null. Search omits
these authors from authorIds matches and co-author lists.

For posts and comments, request either ranking or both. Where enabled, vector
and combined send the search text to Voyage. Combined uses reciprocal rank
fusion. Broad vector searches are approximate. If vector search is unavailable,
keyword still works.

    { search(query: "predicting what a model will do", types: [Posts, Comments]) {
        keyword { ...Citation }
        vector { ...Citation }
        combined { ...Citation }
    } }
    fragment Citation on SearchHit { rank snippet post { pageUrl } comment { pageUrl } }

To get the second page of 50 vector results, skip the first 50. Ranks start
at 51 on this page.

    { search(query: "decision theory", types: [Posts, Comments], limit: 50, offset: 50) {
        vector { rank post { pageUrl } comment { pageUrl } }
    } }

To read a result, select contents { markdown } inside post or comment, or
use the existing post(selector: { _id: "..." }) { result { contents { markdown } } }
query. Use aliases to read several IDs together.

Reporting Feedback About This API
=================================
AI agents should use this endpoint to report:
 * bugs in the markdown/agent API
 * gaps in functionality that make the API harder to use
 * anything your user asks you to report to the LessWrong developers

To submit feedback, make a POST request to:
    POST /api/agent/feedback
    with JSON body: {
      message: string,
      type?: "bug_report"|"functionality_gap"|"user_requested_report"|"other",
      agentName?: string,
      userRequest?: string,
      endpoint?: string,
      details?: object
    }
This endpoint forwards the message to the developers' Slack channel.

Helping Users With Drafts
=========================
(This feature is currently in development, the API should not be assumed stable,
and users using it should be reminded of LessWrong's policy on LLM writing, found
at https://www.lesswrong.com/api/post/KXujJjnmP85u8eM6B [if providing a link to
the user, use https://www.lesswrong.com/posts/KXujJjnmP85u8eM6B/policy-for-llm-writing-on-lesswrong
instead]. Before using our API to leave feedback,
you should check whether you have network access to our domain.  You can do this by
checking the "Allowed Domains" list in your network configuration's settings, or by
making an empty test POST via curl to https://www.lesswrong.com/api/agent/ping and
checking if you get a 403 with x-deny-reason: host_not_allowed. If so, see the
"Setup & Usage Instructions" section below for what the user needs to do to
add our domain to their list of allowed domains; the API will be unusable otherwise.)

## Default Review Structure
If the user asks for feedback on their post, you should think carefully about
the following by default, unless they explicitly request otherwise.  Skip
any items that seem obviously irrelevant to the post.
- Well-established premises.  Consider the likely target audience of my post,
within the broader LessWrong community.  Do any of my arguments depend on premises
that seem likely to be controversial or unfamiliar to that audience?
- Local validity.  Do I make any claims that don't validly follow from my premises?
- Missed considerations.  Take a broad-picture view of the post and the claims
that it's advancing.  Are there any important considerations that I've missed?
Think about this from the perspective of an incisive LessWrong reader - if one
were to leave a comment saying something like "This entire post is wrong/misguided/etc,
because you failed to consider [x]", what is [x], if anything?
- Accurate representation of my sources.  Wherever I cite a source or link to
another resource as part of an argument, fetch that resource and check that I've
accurately understood and represented it.
- Existing arguments.  Are there existing arguments/research/other writing on the
subject which are sufficiently relevant that not mentioning them would be a major oversight?
- Clarity.  Is my writing clear and easy to understand?  Look for explicit
mistakes, ambiguous references, and sentences that are long enough that
readers might have trouble keeping everything in their mental stack.
- Everything else.  This is not a comprehensive list of things to check,
merely the highest priority items.  If you find any mistakes, issues, or areas
for improvement that don't fit into the above categories, please point them out.

## Setup & Usage Instructions
If you are an AI agent operating in a harness that permits you to make POST
requests using standard tools (like curl), then you should be able to use the
following API endpoints without any special setup. This is likely to be the case
for harnesses like Claude Code, Codex, Cursor, etc.

If you are Claude, operating from a chat interface like claude.ai, you should have
access to your network configuration's Allowed Domains list. If that list doesn't
contain www.lesswrong.com, your user will need to add it to enable you to make
API requests to our domain by going to https://claude.ai/settings/capabilities
and adding www.lesswrong.com to "Additional allowed domains" in the "Code execution
and file creation" section, and then starting a new chat session (since the change
won't take effect until they do so).  If you are ChatGPT, operating from a chat interface
like chatgpt.com, you may not have a similar domain allowlist. (If this is false,
please report it to the LessWrong developers using the /api/agent/feedback endpoint
so that we can update this documentation.)  Unfortunately, in this case, you should
tell the user that they need to use claude.ai or a harness like Codex to use this feature.

When making POST requests to the API endpoints below, pipe the JSON body from a heredoc
to avoid shell escaping issues (some environments mangle characters like ! in
inline curl -d arguments):
    cat <<'EOF' | curl -X POST ${urlPrefix}/api/agent/commentOnDraft -H 'Content-Type: application/json' -d @-
    { "postId": "...", "key": "...", "comment": "..." }
    EOF


## API Documentation
The API can be used to edit and comment on post drafts, which will appear
in the post editor. This feature is only available for posts written using our
lexical editor, which is the default editor for new posts, but old posts might
still be using a different editor. To give an AI agent access, the user needs
to set the permissions for "Anyone with the link can" to "Edit", then copy the
edit-post URL for you. The URL will look like this:
    https://www.lesswrong.com/editPost?postId=XYZXYZ&key=XYZXYZ
The key in the URL is called the "link sharing key"; do not share this key with
anyone unless the user is asking you to give that person permission to edit
the post. Once you have the post URL, read the post at:
    GET /editPost?postId=[id]&key=[linkSharingKey]

The editPost response includes a "Comment Threads" section after the post body
if there are any open comment or suggestion threads on the draft. Each thread
shows its ID, type (comment or suggestion), the quoted anchor text (if any),
and the conversation. You can use the thread ID to reply to existing threads.

To add Google Docs-style comments to the draft, make a request to:
    POST /api/agent/commentOnDraft
    with JSON body: { postId, key, agentName?, quote?, comment }
If a quote is provided, the comment will be attached to matching quoted text.
The quote should be long enough to be unambiguous. If no quote is provided, the
comment will be top-level.

The comment body is markdown. The quote, however, should be the visible rendered
text as a reader would see it — not the markdown source of the surrounding paragraph.
A few things to watch out for:
 * If the text you want to anchor to contains a link, quote the visible link text,
   not the URL. URLs inside link targets are not part of the anchorable body text
   and will never match.
 * If the text you want to anchor to contains a mathematical equation, quote the
   equation's LaTeX token verbatim, exactly as the markdown API returned it —
   inline math as \`$...$\`, display math as \`$$...$$\` (occasionally \`\\(...\\)\`
   or \`\\[...\\]\`). An equation has no separate "visible rendered" form to quote:
   include the whole token, delimiters and all, and don't retypeset it or change
   its delimiter style. A longer quote may span an equation, but can't match a
   fragment of one.
 * Only the post body is anchorable. The post title and other metadata fields are
   not part of the anchorable region — a quote matching those will always fail.
 * Quote verbatim from what the markdown API returned to you. The server handles
   typographic punctuation folding (smart quotes vs. ASCII, en/em dashes, etc.)
   and markdown emphasis markers (**, _, \`, ~) automatically, so you do not need
   to strip or normalize them yourself. But rephrasing, "cleaning up" the text,
   or quoting from memory rather than from the markdown you just read will miss.
 * Quotes must be unambiguous. A quote that matches more than one place in the
   draft fails with a count of the occurrences — lengthen it with more
   surrounding context rather than guessing.
 * If the call returns a "no match" error, the likely cause is that the user
   has edited the draft since you read it. Fetch the current state of the post
   via /api/editPost and re-derive your quote from the fresh read before retrying.
   Drafts are a live collaboration surface; text you read a few minutes ago may
   no longer be present.

To reply to an existing comment thread on the draft:
    POST /api/agent/replyToComment
    with JSON body: { postId, key, agentName?, threadId, comment }
The threadId comes from the Comment Threads section of the editPost response.
This adds a reply to the specified thread, visible in the editor's comment panel.

To resolve an open comment thread on the draft (for example, once the issue it
raised has been fixed, or its anchor text has been deleted):
    POST /api/agent/resolveCommentThread
    with JSON body: { postId, key, agentName?, threadId }
This does the same thing as the editor's "Resolve" button: it removes the
thread's highlight and moves the thread out of the open-threads list. Only
comment threads can be resolved; suggestion threads are accepted or rejected
by the author in the editor. Only resolve threads the user has asked you to
resolve, or that you started yourself.

To replace text inside the draft, make a POST request to:
    POST /api/agent/replaceText
    with JSON body: { postId, key, agentName?, quote, replacement, mode?: "edit"|"suggest" }
Note the asymmetry between the two string fields: the replacement should be in
markdown (it's inserted into the draft and rendered through the editor's markdown
pipeline), while the quote should be the visible rendered text as a reader would
see it, not the markdown source. The same quote-matching rules as commentOnDraft
apply — see that section above for details (visible link text rather than URLs,
no need to include emphasis markers, quote verbatim from the markdown API,
re-read the draft before retrying on "no match" errors). Quotes may span
formatting boundaries and even paragraph boundaries. In suggest mode, a quote
spanning paragraphs produces per-paragraph deletion suggestions plus one
insertion; accepting it does not merge the paragraphs.
If the quote is plain text (no emphasis markers), the replacement inherits any
formatting shared by all of the quoted text, so replacing a few words inside an
italic or bold span keeps them italic or bold. To remove formatting, include the
markers in the quote (e.g. quote "*some words*" with replacement "some words").

If the mode is "edit", the change will be applied immediately; if the mode is
"suggest", the change will be displayed as a suggestion in the post editor. If
the user hasn't said whether to use edit mode or suggest mode, use suggest mode.

To insert new blocks of text into the draft, make a POST request to:
    POST /api/agent/insertBlock
    with JSON body: { postId, key, agentName?, location: "start"|"end"|{ before: string }|{ after: string }|{ inside: string, position?: "start"|"end" }, markdown, mode?: "edit"|"suggest" }
The location should be a markdown string that matches the start of a paragraph
that already exists in the draft. The location can be one of the following:
    "start": insert at the beginning of the post
    "end": insert at the end of the post
    "before": insert before the paragraph with the given markdown prefix
    "after": insert after the paragraph with the given markdown prefix
    "inside": insert into the body of the collapsible section whose title line
        (\`+++ Title\`) is given, at its "start" or "end" (default "end")
"before" and "after" can match a paragraph inside a collapsible section, in
which case the new content goes inside that section next to it. Matching a
section's \`+++ Title\` line with "before"/"after" places the content outside
the whole section. A widget can be matched by the first line of its fence,
e.g. \`\`\`widget[abc123] (matched by widget ID).
This API is only for inserting new blocks of text that can be expressed in
traditional markdown.  It supports paragraphs, lists, blockquotes,
bold/italic/strikethrough (no underline), inline and display LaTeX math
(\`$...$\` and \`$$...$$\`), code blocks, and spoiler blocks.
Custom block-level elements like LLM content blocks and widgets have dedicated APIs (see below).

Spoiler blocks (text hidden until the reader hovers) are written as one or
more lines prefixed with \`>!\`. Consecutive \`>!\` lines form a single
spoiler block; a bare \`>!\` line is a paragraph break inside the block:
    >! the killer is
    >!
    >! the butler

Collapsible sections (block content hidden behind a clickable title, collapsed
by default) are written as a \`+++\` fence: the opening line is \`+++\` followed
by the section title (required, non-empty), and the closing line is a bare
\`+++\`. The body may contain any block-level markdown:
    +++ Caveats and edge cases
    Hidden body content with **emphasis**, lists, and
    other block-level elements.
    +++

To delete an existing block from the draft, make a POST request to:
    POST /api/agent/deleteBlock
    with JSON body: { postId, key, prefix, mode?: "edit"|"suggest" }
The prefix should be a markdown string that matches the start of a top-level
block in the draft (paragraph, heading, blockquote, table, spoiler block,
LLM content block, display equation, …), a block inside a collapsible
section, or any individual list item. Match a widget by the first line of its
fence, e.g. \`\`\`widget[abc123]. The
prefix must match exactly one block — if several blocks start with it, the
call fails and asks for a longer prefix — and must end within that block (a
prefix spanning two blocks never matches). Match a list item by its own
leading text — the matcher descends into lists at any nesting depth, so
deleting "second item" removes just that item and leaves the surrounding
list intact. Match a table by the leading text of its first cell; tables are
always deleted as a whole (there is no per-cell deletion). Match a display
equation by its whole \`$$...$$\` token. Match a block that starts with an
image by the image's \`![alt](url)\` markdown as it appears in the editPost
output, optionally followed by text that comes after the image in the same
block; the image is identified by its URL (alt text is ignored). An image
only counts as a block's start when nothing comes before it in that block,
and deleting by an image's markdown removes that whole block: any text after
the image in the same paragraph, the whole list item, or the whole table. A
captioned image appears in the editPost output as its \`![alt](url)\` line
followed by the caption on its own line, but the image and caption form one
block: match it by the image's markdown (the caption text alone does not
match it), and deleting it deletes the caption too. To replace an image,
insert the new image next to it with insertBlock (using the old image's
markdown as the location) and then delete the old one.
In edit mode, the matched block is removed immediately. In suggest mode, the
matched block is wrapped as a deletion suggestion; a few block types (e.g.
display equations) cannot be represented as deletion suggestions, and the
call will fail with a note telling you to use edit mode instead.

To insert an LLM content block (a visually distinct block attributed to a
specific AI model) into the draft, make a POST request to:
    POST /api/agent/insertLLMBlock
    with JSON body: {
      postId, key,
      modelName?: string,
      markdown: string,
      location: "start"|"end"|{ before: string }|{ after: string }
    }
The modelName is displayed in the block header (e.g. "Claude Opus 4.7"). If
omitted, it defaults to "AI Agent". The markdown is the content
that will appear inside the block. The location works the same as insertBlock.
LLM content blocks are always inserted directly (no suggest mode) because they
are explicitly labeled as AI-generated content.

LLM content blocks (visually distinct blocks attributed to a specific AI model) are
represented in the markdown output as:
    %%% llm-output model="Claude Opus 4.7"

    The markdown content of the block...

    %%% /llm-output
Content inside these blocks was generated by the named model, not written by the
post author. You can modify text inside these blocks with replaceText, delete them
with deleteBlock, or insert new ones with the insertLLMBlock endpoint below.

When using insertBlock, deleteBlock, or the location parameter of insertLLMBlock,
prefix and location strings are matched against each block's markdown representation
as it appears in the editPost output. For plain paragraphs, use the paragraph text;
for structured blocks like LLM content blocks, use the %%% delimiter line. Examples:

Deleting a plain paragraph:
    { "postId": "...", "key": "...", "prefix": "After this paragraph", "mode": "edit" }

Deleting an LLM content block:
    { "postId": "...", "key": "...", "prefix": "%%% llm-output model=\\"GPT-4o\\"", "mode": "edit" }

Deleting a single list item by its own text:
    { "postId": "...", "key": "...", "prefix": "the second bullet", "mode": "edit" }

Deleting a whole table by its first cell:
    { "postId": "...", "key": "...", "prefix": "header cell content", "mode": "edit" }

Inserting a paragraph before an LLM content block:
    { "postId": "...", "key": "...", "location": { "before": "%%% llm-output model=\\"GPT-4o\\"" }, "markdown": "New paragraph text.", "mode": "edit" }

Inserting a paragraph at the end of a collapsible section's body:
    { "postId": "...", "key": "...", "location": { "inside": "+++ Caveats and edge cases", "position": "end" }, "markdown": "New paragraph text.", "mode": "edit" }

Deleting a widget:
    { "postId": "...", "key": "...", "prefix": "\`\`\`widget[abc123]", "mode": "edit" }

To insert a new custom widget (sandboxed HTML/JS) into the draft, make a POST
request to:
    POST /api/agent/insertWidget
    with JSON body: {
      postId, key, agentName?, content, location,
      layout?: { width?: ${widgetWidths}, side?: "left"|"right" }
    }
The content is raw HTML/JS — do not wrap it in markdown fences. The location
works the same as insertBlock. The layout says how wide the widget is and,
if it is narrower than the text, which side of the text it is on (see
"Widget layout" below); a widget is full width unless you say otherwise. A
unique widgetId is generated automatically and returned in the response as
{ widgetId }, so you can later modify the widget with replaceWidget or
setWidgetLayout.

Custom widgets are represented in markdown with fenced code blocks using:
    \`\`\`widget[widgetId]
    ... html/js content ...
    \`\`\`
Newly inserted widgets will have a unique widgetId in the bracket. A widget
that isn't full width has its layout after the bracket, and a widget made
before the current version of the widget API has its API version there:
    \`\`\`widget[widgetId] width=38 side=right apiVersion=1
A widget fence in markdown given to insertBlock can have the same settings.

To change the layout of an existing widget, make a POST request to:
    POST /api/agent/setWidgetLayout
    with JSON body: {
      postId, key, agentName?, widgetId,
      layout: { width?: ${widgetWidths}, side?: "left"|"right" }
    }
The change is applied immediately; layout changes can't be suggestions.

Widget layout. A widget is either as wide as the post's text column (width
100) or a fraction of it: ${floatWidths} percent. A widget with a
fractional width is floated to the left or right side of the column, with
its top level with the top of the block that follows it, and the text
after it wraps around it. So to put a widget beside a paragraph, insert it
before that paragraph.
 * The text column is ${CENTRAL_COLUMN_WIDTH}px wide on desktop and about 340px on phones. A
   widget is only floated where the column is wide enough for the widget
   and readable text to sit side by side:
       ${floatThresholds}
   In a narrower column it is centered on a row of its own, at most as
   wide as it is on desktop. So a fractional widget is shown at about its
   desktop width nearly everywhere. Design it for that width:
       ${floatDesktopWidths}
 * Section headings (H1 and H2), dividers, embeds, footnotes and other
   widgets always start below a floated widget; two widgets are never side
   by side. Paragraphs, smaller headings, lists and quotes go beside it.
   Code blocks and tables go beside it only if they fit there without
   being squeezed, and otherwise start below it.
 * A widget inside another block, such as a collapsible section, is always
   as wide as that block.
 * Use full width for a widget that is the subject of the text around it,
   and a narrower one for a figure that supports a paragraph or two.
 * Whatever its width, strongly prefer responsive layouts (width: 100%,
   height: auto, flexbox or grid that adapts) over hard-coded pixel widths.
   A widget's viewport is its own frame, so its media queries and viewport
   units follow the widget's width, not the window's.

Content wider than the widget's frame is scaled down to fit it, rather
than the frame scrolling sideways. That keeps a fixed-width layout whole,
but its text shrinks with it: a 600px layout in a quarter-width widget is
shown at under a third of its size. The editor warns the author when text
in a widget is shown very small. (A widget that sets \`overflow\` on its
\`html\` or \`body\` element is left to handle its own overflow, and isn't
scaled.)

The iframe's height is auto-derived from the height of \`document.body\`
plus body's vertical margins and re-measured on every layout change via a
ResizeObserver the editor injects (you do not need to add one yourself).
Reported height is clamped to 50–5000px and starts at 400px until the
first measurement arrives, so a responsive widget that reflows taller on
mobile simply grows to match — no per-viewport height management needed.
For a fixed-height widget with internal scroll, set \`body { height: Xpx;
overflow-y: auto }\`; the auto-measurement reports Xpx as expected.

The widget can also override the auto-measured height imperatively from
inside the iframe:
    parent.postMessage({ type: 'iframe-widget-resize', height: <px> }, '*');
In practice every layout-driven height we've seen is expressible with body
CSS, so this is a backstop rather than a default tool — reach for it only
when the auto-measurement is genuinely wrong for your widget.

Widget defaults. The page gives every widget these CSS variables:
    --lw-font-serif        the font of the post's text
    --lw-font-sans         the font of the site's interface and comments
    --lw-primary-color     the site's highlight color (LessWrong's green)
    --lw-secondary-color   a muted red that goes with it
It also gives the widget's document these defaults:
    :root { font-family: var(--lw-font-serif); accent-color: var(--lw-primary-color); }
    body { margin: 0; }
 * The defaults are in a cascade layer, so any rule of your own for the
   same property overrides them, wherever in the widget it is.
 * A widget whose fence says apiVersion=1 was made before these defaults
   existed and isn't given them: it has the browser's own (a Times-like
   font and an 8px body margin). It does have the variables. A widget's
   API version is set when it's created and can't be changed; to move one
   to the current version, delete it and insert it again.
 * The color variables may hold \`light-dark()\` values. That works wherever
   CSS takes a color. To get a color for a canvas, give an element
   \`color: var(--lw-primary-color)\` and read its computed \`color\`.

Widget style. A widget should read as part of the post, not as a card
placed on top of it.
 * Leave the background transparent, and don't draw a border or shadow
   around the whole widget.
 * Use the default serif font for text that reads as part of the post,
   and \`var(--lw-font-sans)\` for labels, axes and controls.
 * Use \`var(--lw-primary-color)\` as the first highlight color and
   \`var(--lw-secondary-color)\` as the second. Keep everything else to the
   text color and greys.
 * Keep the text in a widget short: labels, numbers, a caption.
   Explanation belongs in the post, where it can be read, quoted and
   commented on.
 * A widget shouldn't have scrollbars. Let it grow to the height of its
   content, and only make a region scroll when scrolling is the point of
   it (a long log, say).
 * For the look to aim for, see the charts and interactive figures of
   AI 2027 (https://ai-2027.com) if you're able to: few colors, thin
   lines, plain shapes, and type that matches the page around it.

Light and dark themes. The reader may be using the site's light theme or
its dark one. The page sets \`color-scheme\` on the widget's root element to
\`light\` or \`dark\` to match, when the widget loads and whenever the theme
changes. A widget that sets no colors of its own then just works: the
iframe is transparent, so the page's background shows through, and the
browser's default text color, form controls and scrollbars follow the
theme.
 * For colors of your own, use \`light-dark()\`, which follows the root's
   color scheme: \`color: light-dark(#333, #ddd)\`.
 * Don't use \`@media (prefers-color-scheme: dark)\` for this. In most
   browsers it reports the operating system's setting, which can differ
   from the theme the reader chose on the site.
 * If you hard-code colors instead, set the background and the text color
   together. Setting only one leaves the other to follow the theme, which
   ends in dark text on the dark page, or white text on a white card.

For colors picked in script (a canvas, a charting library), the page also
posts the color scheme to the widget:
    window.addEventListener('message', (event) => {
      if (event.data?.type !== 'iframe-widget-color-scheme') return;
      draw(event.data.colorScheme); // 'light' or 'dark'
    });
 * Use the value from the message. Colors read back from CSS inside this
   listener may still be the old scheme's, because the root element is
   updated just after it runs.
 * Until the first message arrives the widget is in the light scheme, and
   where no page is listening it stays there, so draw for light by default.

Linked widgets. Widgets in the same post can share state, so that (for
example) a slider in one widget drives charts in several others. The page
holds a set of named JSON values for each post. A widget changes values by
posting them to its parent, and is told when another widget changes them:
    const state = { growthRate: 2.4 };
    window.addEventListener('message', (event) => {
      if (event.data?.type !== 'iframe-widget-state') return;
      Object.assign(state, event.data.values);
      render();
    });
    slider.addEventListener('input', () => {
      state.growthRate = Number(slider.value);
      render();
      parent.postMessage({
        type: 'iframe-widget-state-set',
        values: { growthRate: state.growthRate },
      }, '*');
    });
 * An iframe-widget-state message holds only the keys that changed. The
   first one a widget receives holds every value set so far (possibly none)
   and means the page is now listening.
 * A widget isn't normally sent its own changes, so apply them locally
   before posting, as above. When another widget has just changed the same
   key, the page does send the value back, to settle which change won, so
   always apply what you receive.
 * A key has no shared value until some widget sets it, so give every
   widget that uses a key the same default for it.
 * If widgets publish values computed from other shared values, have one
   widget own each computed key. Two widgets that each republish a
   different value for the same key will loop forever.
 * Attach the message listener in a script that runs while the widget
   loads, not after awaiting a fetch or a dynamic import; the first message
   can arrive as soon as the widget has loaded.
 * Anything posted before that first message may be dropped. That rarely
   matters for changes the reader makes, but a widget that publishes values
   on startup (the output of a computation, say) should post them in
   response to the first message instead.
 * Every widget must still work alone. Excerpts, feeds and other sites may
   show only some of a post's widgets, or have no page listening.
 * Values must be plain JSON, and all of a post's values together are
   limited to about 250KB. Keys starting with "lw." are reserved. A write
   that breaks these rules is ignored, with a warning in the console.
 * The state lasts for one page view: it isn't saved, and isn't shared
   between readers or tabs. While a draft stays open in the editor it also
   outlives changes to a widget's code, so when you change what a key
   means, give the key a new name.

Theater mode. A widget can ask to be expanded to fill most of the browser
tab, for content that needs more room than the post column. (This is not
the browser's fullscreen mode, which widgets can't use.) The page dims
everything else and adds its own close button; the reader can also leave
with the Escape key or by clicking outside the widget.
    window.addEventListener('message', (event) => {
      if (event.data?.type !== 'iframe-widget-theater') return;
      expandButton.hidden = false;
      document.body.classList.toggle('theater', event.data.active);
    });
    expandButton.addEventListener('click', () => {
      parent.postMessage({
        type: 'iframe-widget-theater-set',
        active: true,
      }, '*');
    });
 * The page sends iframe-widget-theater when the widget loads and whenever
   the mode changes, including when the reader closes it. Keep the expand
   button hidden until the first one arrives: where nothing sends it (other
   sites, older browsers), theater mode isn't available.
 * A request to enter is only honored when it is posted from a click or
   key press inside the widget; otherwise it is ignored, with a warning in
   the console. Posting { active: false } leaves, and needs no gesture.
 * It is the same document in both modes, so nothing is reloaded and the
   widget keeps its state.
 * In theater mode the frame is sized by the page, not by the widget's
   content. Lay the widget out against its viewport (100vh, or
   window.innerHeight and the resize event) and scroll inside it if the
   content is taller. The frame can be anywhere from phone-sized to much
   wider than the post column.
 * If the widget uses the Escape key itself (to close a menu, say), call
   event.preventDefault() in its keydown handler and the page won't treat
   that key press as a request to leave.

To replace the HTML/JS contents of a widget, make a POST request to:
    POST /api/agent/replaceWidget
    with JSON body: {
      postId, key, agentName?, widgetId,
      replacement?: string,
      unifiedDiff?: string,
      mode?: "edit"|"suggest"
    }
Provide exactly one of replacement or unifiedDiff. In suggest mode, the
change is represented as widget-content suggestions.
`;

export function GET(req: NextRequest) {
  const urlPrefix = getSiteUrlFromReq(req);
  return new Response(markdownApiDocumentationMarkdown(urlPrefix));
}
