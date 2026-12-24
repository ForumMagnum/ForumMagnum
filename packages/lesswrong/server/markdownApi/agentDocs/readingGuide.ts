import { mainResultLimits, otherResultLimits } from "@/server/search/publicSearchLimits";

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

Finds posts, comments and wikitags by keyword and by meaning, with the best matches
first. Users and sequences are found by keyword only. Only \`search\` is required.

Describe what you're looking for in a few words or a sentence, and try several
searches with different wording. To find a post you know of, search for words from
its title and its author's name. For an exact phrase, put it in double quotes, which
turns off searching by meaning.

- mode: hybrid, keyword or semantic. Default: hybrid, which works as described above.
  keyword searches by keyword only. semantic searches by meaning only, so it can't
  find users or sequences, and quotes have no effect
- type: posts, comments, tags, users or sequences. Default: all of them
- author: a user's slug
- tag: a wikitag's slug
- after, before: publication date as YYYY-MM-DD, in UTC. Includes the after date,
  but not the before date
- includeNegativeKarma: true to include posts with negative karma, which are left
  out by default
- excludeAuthor: a user's slug. Leaves out their posts, including ones they
  coauthored, and their comments
- excludeTag: a wikitag's slug. Leaves out posts with the tag, comments on those posts,
  comments on the wikitag, and the wikitag itself
- excludePostAndComments: a post's ID. Leaves out the post and all comments on it
- excludeCommentAndReplies: a comment's ID. Leaves out the comment and every reply
  under it, at any depth
- limit: results of each type. Default ${mainResultLimits.default} for posts and comments (maximum ${mainResultLimits.max}), and
  ${otherResultLimits.default} for the others (maximum ${otherResultLimits.max})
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

Look up several posts by ID. For comments, use commentIds in the same way:

    { posts(
        selector: { default: { exactPostIds: ["uMQ3cqWDPHhjtiesc", "AqsjZwxHNqH64C2b6"] } }
        limit: 100
      ) { results { _id title contents { markdown } } } }

- sortBy (comments) or sortedBy (posts): "new", "old" or "top" (highest karma).
- after and before work as in search, and are optional.
- limit: maximum 5,000. Always set one.
- offset: number of results to skip, next to limit. Maximum 2,000. To get more
  results than this allows, query one date range at a time.
- totalCount: number of matches, including those beyond the limit.
- One request can hold several queries, if each has a name:
  { a: comments(...) { ... } b: comments(...) { ... } }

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
