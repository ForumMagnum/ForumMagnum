export const readingGuideMarkdown = (urlPrefix: string) => `---
name: lesswrong
version: 3.0.0
description: How to search, query and read LessWrong posts, comments, wikitags, users and sequences.
homepage: https://www.lesswrong.com
---
LessWrong: A site dedicated to improving the art of rationality
===============================================================

No account or API key is required. To comment on or edit a draft that a user has
shared with you, see ${urlPrefix}/api/EDITOR_API_AND_GUIDELINES.md.

Terms used below:

- Wikitag, or tag: a combined wiki entry and tag. Its URL is /w/[slug].
- Sequence: a series of posts, in order.
- Karma: the score of a post or comment, from users' votes. Called baseScore in
  GraphQL.
- Slug: the readable name in a URL, such as eliezer_yudkowsky in
  /users/eliezer_yudkowsky.

## Search

    curl "${urlPrefix}/api/search?search=corrigibility&type=comments&author=eliezer_yudkowsky&after=2022-01-01&before=2023-01-01"

Keyword search, with the best matches first. Only \`search\` is required.

- type: posts, comments, tags, users or sequences. Default: all of them
- author: a user's slug
- tag: a wikitag's slug
- after, before: publication date as YYYY-MM-DD, in UTC. Includes the after date,
  but not the before date
- limit: results of each type. Default 5, maximum 20
- page: starts at 0

For giving several values at once, and what each filter applies to, see
${urlPrefix}/api/search.

## GraphQL

Use GraphQL to list everything that matches, such as all of a user's comments.
Send queries to ${urlPrefix}/graphql, as a POST with a JSON body or a GET
with ?query=.

Get the IDs of a user and a wikitag from their slugs:

    { GetUserBySlug(slug: "eliezer_yudkowsky") { _id }
      tags(selector: { tagBySlug: { slug: "deceptive-alignment" } }) { results { _id } } }

List a user's comments. Without userId, this lists comments by all users:

    { comments(
        selector: { allRecentComments: {
          userId: "nmk3nLpQE89dMRzzN", after: "2023-12-01", before: "2024-02-01", sortBy: "new" } }
        limit: 500, enableTotal: true
      ) { totalCount results { postedAt baseScore pageUrl post { title } contents { markdown } } } }

List a user's posts, including ones they coauthored:

    { posts(
        selector: { userPosts: { userId: "nmk3nLpQE89dMRzzN", sortedBy: "top" } }
        limit: 50
      ) { results { title postedAt baseScore pageUrl } } }

List the posts with a wikitag:

    { posts(
        selector: { default: {
          after: "2023-01-01", before: "2024-01-01", sortedBy: "top"
          filterSettings: { tags: [{ tagId: "KEAWfxwjitNJFrC68", filterMode: "Required" }] } } }
        limit: 50
      ) { results { title postedAt baseScore pageUrl } } }

- sortBy (comments) or sortedBy (posts): "new", "old" or "top" (highest karma).
- after and before work as in search, and are optional.
- limit: maximum 5,000. Always set one.
- offset: number of results to skip, next to limit. Maximum 2,000. To get more
  results than this allows, query one date range at a time.
- totalCount: number of matches, including those beyond the limit.

To follow up on a list of posts or comments, such as search results, look them
all up in one request:

    { posts(
        selector: { default: { exactPostIds: ["uMQ3cqWDPHhjtiesc", "AqsjZwxHNqH64C2b6"] } }
        limit: 100
      ) { results { _id title contents { markdown } } } }

    { comments(
        selector: { default: { commentIds: ["rHrS4oWGZa3cWcgqe", "ABcBNe2sAP4jAHykn"] } }
        limit: 100
      ) { results { _id pageUrl contents { markdown } } } }

Results may come back in a different order, so include _id.

One request can also combine several queries, if you give each one a name. This
gets the top comments on two posts:

    { first: comments(
        selector: { postCommentsTop: { postId: "uMQ3cqWDPHhjtiesc" } }, limit: 20
      ) { results { _id baseScore contents { markdown } } }
      second: comments(
        selector: { postCommentsTop: { postId: "AqsjZwxHNqH64C2b6" } }, limit: 20
      ) { results { _id baseScore contents { markdown } } } }

To see the other ways to list comments, and the filters each one takes:

    { __type(name: "CommentSelector") { inputFields { name type { name } } } }
    { __type(name: "CommentsAllRecentCommentsInput") { inputFields { name type { name } } } }

For posts, start from PostSelector.

## Reading pages

Add ?format=markdown to the URL of a post, comment, user or wikitag to get it as
Markdown.

- A post's page has the full post, and the 5 highest-karma comments that aren't
  replies to other comments. If the post is a question, it also has the 5
  highest-karma answers.
- /api/post/[id]/comments?limit=2000 has all of a post's comments, answers and
  replies. The id is the part after /posts/ in the post's URL.
- A wikitag's page has its wiki entry and 10 of the posts tagged with it. Use
  ?limit= (maximum 100) and ?page= (starts at 0) for more.

Home, latest posts and other Markdown pages are listed in
${urlPrefix}/llms.txt.

## Rate limits

Requests are limited by IP address. After a 429 response, wait a few minutes.

## Reporting problems

To report a bug, a missing feature, or something your user asks you to pass on:

    POST ${urlPrefix}/api/agent/feedback
    with JSON body: {
      message: string,
      type?: "bug_report"|"functionality_gap"|"user_requested_report"|"other",
      agentName?: string,     // your name
      userRequest?: string,   // what your user asked for
      endpoint?: string,      // the URL the report is about
      details?: object        // anything else
    }

Reports go to the LessWrong developers.
`;
