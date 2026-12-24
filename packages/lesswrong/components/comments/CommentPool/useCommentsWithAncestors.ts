import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const CommentsWithAncestorsQuery = gql(`
  query CommentPoolCommentsWithAncestors($commentIds: [String!]!) {
    CommentsWithAncestors(commentIds: $commentIds) {
      ...CommentsListWithParentMetadata
    }
  }
`);

const noComments: CommentsListWithParentMetadata[] = [];

/**
 * Load comments that a pool wasn't given. If the IDs change, the previous
 * results are returned until the new ones have loaded.
 */
export function useCommentsWithAncestors(commentIds: string[]): {
  comments: CommentsListWithParentMetadata[],
  loading: boolean,
} {
  const { data, previousData, loading } = useQuery(CommentsWithAncestorsQuery, {
    variables: { commentIds },
    skip: !commentIds.length,
  });
  return { comments: (data ?? previousData)?.CommentsWithAncestors ?? noComments, loading };
}
