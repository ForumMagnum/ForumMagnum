import gql from "graphql-tag";
import { parseSearchDate, PublicSearchFilters, resolveSearchFilters, runPublicSearch, searchInputError } from "@/server/search/publicSearch";

const defaultLimit = 10;
const maxLimit = 100;

interface SearchArgs extends Omit<PublicSearchFilters, "after" | "before"> {
  query: string;
  after?: string | null;
  before?: string | null;
  limit?: number | null;
  offset?: number | null;
}

export const searchGraphQLTypeDefs = gql`
  enum SearchResultType {
    post
    comment
    tag
    user
    sequence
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
    totalCount: Int!
  }

  extend type Query {
    """
    Keyword search. Several authorSlugs or tagSlugs match documents with any of
    them. Posts and comments match the tags of the post, users the tags on their
    profile, and tags themselves; sequences have no tags, and tags have no author.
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
      limit: Int = 10
      offset: Int = 0
    ): SearchResults!
  }
`;

export const searchGraphQLQueries = {
  async search(_root: void, { query, limit, offset, after, before, ...filters }: SearchArgs, context: ResolverContext) {
    const page = { query, limit: limit ?? defaultLimit, offset: offset ?? 0 };
    if (page.limit < 1 || page.limit > maxLimit) {
      throw searchInputError(`limit must be between 1 and ${maxLimit}.`);
    }
    if (page.offset < 0) {
      throw searchInputError("offset can't be negative.");
    }
    const resolvedFilters = await resolveSearchFilters({
      ...filters,
      after: parseSearchDate("after", after),
      before: parseSearchDate("before", before),
    }, context);
    return await runPublicSearch(resolvedFilters, page, context);
  },
};
