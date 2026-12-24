import gql from "graphql-tag";
import { parseSearchDate, parseSearchMode, PublicSearchFilters, resolveSearchFilters, runPublicSearch, searchInputError } from "@/server/search/publicSearch";
import { mainResultLimits } from "@/server/search/publicSearchLimits";

interface SearchArgs extends Omit<PublicSearchFilters, "mode" | "after" | "before"> {
  query: string;
  mode: string;
  after?: string | null;
  before?: string | null;
  limit: number;
  offset: number;
}

export const searchGraphQLTypeDefs = gql`
  enum SearchResultType {
    posts
    comments
    tags
    users
    sequences
  }

  type SearchResult {
    type: SearchResultType!
    "Plain text from the part of the document that best matches the query"
    snippet: String
    post: Post
    comment: Comment
    tag: Tag
    user: User
    sequence: Sequence
  }

  type SearchResults {
    results: [SearchResult!]!
    "Number of keyword matches, or null in semantic mode"
    totalCount: Int
    "Says why search by meaning wasn't used, if hybrid mode only used keywords for posts, comments and tags"
    notice: String
  }

  extend type Query {
    """
    The mode is hybrid, keyword or semantic. Hybrid finds posts, comments and tags
    by keyword and by meaning, or only by keyword for an exact phrase in double
    quotes. Keyword uses only keywords, and semantic only meaning. Users and
    sequences are always found by keyword, so semantic can't search for them.
    Posts with negative karma are left out unless includeNegativeKarma is true.
    Several authorSlugs or tagSlugs match documents with any of them. Posts and
    comments match the tags of the post, and tags match themselves.
    Users and sequences have no tags, and tags have no author.
    excludeAuthorSlugs leaves out posts, including coauthored ones, and comments
    by the authors. excludeTagSlugs leaves out the tags, posts with them, and
    comments on either. excludePostsAndComments takes post IDs, and leaves out the
    posts and all comments on them. excludeCommentsAndReplies takes comment IDs, and
    leaves out the comments and every reply under them, at any depth.
    Dates are when a post or comment was published, or when a tag, user or
    sequence was created: from after, up to but not including before. They can be
    YYYY-MM-DD or a full ISO 8601 time, in UTC.
    """
    search(
      query: String!
      mode: String! = "hybrid"
      types: [SearchResultType!]
      authorSlugs: [String!]
      tagSlugs: [String!]
      after: String
      before: String
      includeNegativeKarma: Boolean! = false
      excludeAuthorSlugs: [String!]
      excludeTagSlugs: [String!]
      excludePostsAndComments: [String!]
      excludeCommentsAndReplies: [String!]
      limit: Int! = ${mainResultLimits.default}
      offset: Int! = 0
    ): SearchResults!
  }
`;

export const searchGraphQLQueries = {
  async search(_root: void, { query, mode, limit, offset, after, before, ...filters }: SearchArgs, context: ResolverContext) {
    if (limit < 1 || limit > mainResultLimits.max) {
      throw searchInputError(`limit must be between 1 and ${mainResultLimits.max}.`);
    }
    if (offset < 0) {
      throw searchInputError("offset can't be negative.");
    }
    const resolvedFilters = await resolveSearchFilters({
      ...filters,
      mode: parseSearchMode(mode),
      after: parseSearchDate("after", after),
      before: parseSearchDate("before", before),
    }, context);
    return await runPublicSearch(resolvedFilters, { query, limit, offset }, context);
  },
};
