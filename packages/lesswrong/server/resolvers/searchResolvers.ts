import gql from "graphql-tag";
import { parseSearchDate, PublicSearchFilters, resolveSearchFilters, runPublicSearch, searchInputError } from "@/server/search/publicSearch";
import { combinedSearchLimits } from "@/server/search/publicSearchLimits";

interface SearchArgs extends Omit<PublicSearchFilters, "after" | "before"> {
  query: string;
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
    "Number of keyword matches"
    totalCount: Int!
  }

  extend type Query {
    """
    Finds posts and comments by keyword and by meaning, and tags, users and
    sequences by keyword only. An exact phrase in double quotes turns off
    searching by meaning. Posts with negative karma are left out unless
    includeNegativeKarma is true.
    Several authorSlugs or tagSlugs match documents with any of them. Posts and
    comments match the tags of the post, and tags match themselves.
    Users and sequences have no tags, and tags have no author.
    Dates are when a post or comment was published, or when a tag, user or
    sequence was created: from after, up to but not including before. They can be
    YYYY-MM-DD or a full ISO 8601 time, in UTC.
    """
    search(
      query: String!
      types: [SearchResultType!]
      authorSlugs: [String!]
      tagSlugs: [String!]
      after: String
      before: String
      includeNegativeKarma: Boolean! = false
      limit: Int! = ${combinedSearchLimits.default}
      offset: Int! = 0
    ): SearchResults!
  }
`;

export const searchGraphQLQueries = {
  async search(_root: void, { query, limit, offset, after, before, ...filters }: SearchArgs, context: ResolverContext) {
    if (limit < 1 || limit > combinedSearchLimits.max) {
      throw searchInputError(`limit must be between 1 and ${combinedSearchLimits.max}.`);
    }
    if (offset < 0) {
      throw searchInputError("offset can't be negative.");
    }
    const resolvedFilters = await resolveSearchFilters({
      ...filters,
      after: parseSearchDate("after", after),
      before: parseSearchDate("before", before),
    }, context);
    return await runPublicSearch(resolvedFilters, { query, limit, offset }, context);
  },
};
