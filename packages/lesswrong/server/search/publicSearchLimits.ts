export interface SearchResultLimits {
  default: number;
  max: number;
}

/** For posts and comments, and for the GraphQL query, which returns every type in one list */
export const mainResultLimits: SearchResultLimits = { default: 20, max: 100 };
export const otherResultLimits: SearchResultLimits = { default: 5, max: 20 };

export const longDiscussionSize = 10;
export const maxCommentsPerShortDiscussion = 2;
