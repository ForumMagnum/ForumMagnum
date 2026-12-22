/**
 * Documentation for agents that want to read or search the site. Served at
 * /api/SKILL.md, which is where robots.txt, llms.txt and the footer of every
 * Markdown page point. The API for post drafts is in draftEditingGuide.ts.
 */
export const readingGuideMarkdown = (urlPrefix: string) => `---
name: lesswrong
version: 3.0.0
description: How to read, search and query LessWrong posts, comments, wikitags, users and sequences.
homepage: https://www.lesswrong.com
---
LessWrong: A site dedicated to improving the art of rationality
===============================================================

There are three ways to get content. None of them needs an account or a key.

| You want | Use |
|---|---|
| To read a page you have the URL of | The page's Markdown version |
| To find something by its words | ${urlPrefix}/api/search |
| Lists: everything by an author, in a date range, or with a wikitag | GraphQL, at ${urlPrefix}/graphql |

To comment on or edit a post draft that a user has shared with you, see
${urlPrefix}/api/EDITOR_API_AND_GUIDELINES.md instead.

## Reading pages as Markdown

Most pages have a Markdown version, which is much smaller than the HTML. Get it
with an Accept header or a query parameter:

    curl -H "Accept: text/markdown" ${urlPrefix}/posts/uMQ3cqWDPHhjtiesc
    curl "${urlPrefix}/posts/uMQ3cqWDPHhjtiesc?format=markdown"

or use these routes directly:

| Route | Contents |
|---|---|
| /api/post/[id or slug] | A post and its top comments. ?compact=1 omits tables, equations and images |
| /api/post/[id or slug]/comments | A post's comments. ?sort=top, new or old; ?limit=n |
| /api/post/[id or slug]/comments/[commentId] | One comment |
| /api/user/[slug] | A user's profile, with some of their posts and comments |
| /api/tag/[slug] | A wikitag: its wiki page and posts |
| /api/sequence/[id] | A sequence |
| /api/home, /api/latest, /api/recent, /api/curated | Lists of posts. ?limit=n, up to 100 |
| /api/rationality, /api/codex, /api/hpmor | Collections |
| /api/community | In-person events and groups. ?lat=..&lng=.. for nearby ones |
| /api/about, /api/faq, /api/contact | About the site |

A post's URL is /posts/[id]/[slug], a user's is /users/[slug], and a wikitag's
is /w/[slug].

## Searching

    curl "${urlPrefix}/api/search?search=decision+theory&type=comments&limit=20"

This is keyword search. Parameters:

| Parameter | Meaning |
|---|---|
| type | posts, comments, tags, users or sequences. Without it you get some of each |
| author | An author's slug, from their profile URL |
| tag | A wikitag's slug, from its URL |
| after, before | Dates, such as 2023-01-01 |
| limit | Results per type, up to 20 |
| page | Starts at 0 |

type, author and tag can be repeated, or given several values separated by
commas. For example, a user's comments about a topic in 2023:

    curl "${urlPrefix}/api/search?search=interpretability&type=comments&author=johnswentworth&after=2023-01-01&before=2024-01-01"

Results are ranked by relevance. For a complete list of what someone wrote, use
GraphQL.

## Querying with GraphQL

Send a POST request with a JSON body to ${urlPrefix}/graphql:

    cat <<'EOF' | curl ${urlPrefix}/graphql -H "Content-Type: application/json" -d @-
    {"query": "{ GetUserBySlug(slug: \\"johnswentworth\\") { _id displayName } }"}
    EOF

If you can only send GET requests, put the URL-encoded query in the URL:

    ${urlPrefix}/graphql?query=%7BGetUserBySlug(slug%3A%22johnswentworth%22)%7B_id%7D%7D

The schema can be introspected. These queries cover most needs. Filters take
IDs, so look up a user's or wikitag's ID first.

A user's ID, from the slug in their profile URL:

    { GetUserBySlug(slug: "johnswentworth") { _id displayName postCount commentCount } }

Everything a user commented in a date range, with full text:

    { comments(
        selector: { allRecentComments: {
          userId: "MEu8MdhruX5jfGsFQ", after: "2023-12-01", before: "2024-02-01", sortBy: "new" } }
        limit: 500, enableTotal: true
      ) { totalCount results {
        _id postedAt baseScore pageUrl
        post { title }
        contents { markdown }
    } } }

The highest-karma comments on the whole site in a date range:

    { comments(
        selector: { allRecentComments: { after: "2023-01-01", before: "2023-02-01", sortBy: "top" } }
        limit: 20
      ) { results { postedAt baseScore pageUrl user { displayName } contents { markdown } } } }

The same search as /api/search, with the documents' own fields:

    { search(
        query: "interpretability", types: [post, comment], authorSlugs: ["johnswentworth"]
        after: "2023-01-01", before: "2024-01-01", limit: 20
      ) { totalCount results {
        type snippet
        post { title postedAt baseScore pageUrl }
        comment { postedAt baseScore pageUrl contents { markdown } }
    } } }

A user's posts:

    { posts(selector: { userPosts: { userId: "MEu8MdhruX5jfGsFQ", sortedBy: "top" } }, limit: 50) {
        results { _id title postedAt baseScore pageUrl } } }

A wikitag's ID, from the slug in its URL:

    { tags(selector: { tagBySlug: { slug: "deceptive-alignment" } }, limit: 1) {
        results { _id name postCount } } }

Posts with a wikitag. after and before work here too:

    { posts(
        selector: { default: {
          sortedBy: "top"
          filterSettings: { tags: [{ tagId: "KEAWfxwjitNJFrC68", filterMode: "Required" }] } } }
        limit: 50
      ) { results { _id title postedAt baseScore pageUrl } } }

A post with its full text, and all of its comments:

    { post(selector: { _id: "uMQ3cqWDPHhjtiesc" }) {
        result { title postedAt user { displayName } contents { markdown } } }
      comments(selector: { postCommentsTop: { postId: "uMQ3cqWDPHhjtiesc" } }, limit: 1000) {
        results { _id parentCommentId postedAt baseScore user { displayName } contents { markdown } } } }

Replies to a comment:

    { comments(selector: { commentReplies: { parentCommentId: "HbhpgBGbShwxz9Xxz" } }, limit: 50) {
        results { _id user { displayName } contents { markdown } } } }

Limits: a query returns at most 5,000 results, and \`offset\` can be at most
2,000. Asking for more than 5,000 gives you 5,000 without an error, so select
\`totalCount\` with \`enableTotal: true\` when you need to know that a list is
complete. To read a longer list, split it into date ranges.

## Rate limits

Requests are limited per IP address. If you get a 429 response, wait a few
minutes before trying again. One GraphQL query for 500 comments counts as one
request, so prefer it to fetching comments one at a time.

## Reporting problems

To report a bug or a gap in these APIs, or anything your user asks you to pass on
to the LessWrong developers:

    POST /api/agent/feedback
    with JSON body: {
      message: string,
      type?: "bug_report"|"functionality_gap"|"user_requested_report"|"other",
      agentName?: string,
      userRequest?: string,
      endpoint?: string,
      details?: object
    }

The message is forwarded to the developers' Slack channel. To check whether you
have network access to the site at all, use /api/agent/ping.
`;
