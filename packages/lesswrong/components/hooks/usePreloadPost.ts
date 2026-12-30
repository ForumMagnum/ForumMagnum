import { useCallback } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';

const PostPreloadQuery = gql(`
  query PostPreload($documentId: String) {
    post(input: { selector: { documentId: $documentId } }, allowNull: true) {
      result {
        ...PostsListWithVotes
      }
    }
  }
`);

/**
 * Returns a function that loads a post into the apollo cache with the fragment
 * that `usePostPreload` looks for, so that navigating to the post can show the
 * start of it immediately.
 */
export function usePreloadPost() {
  const apolloClient = useApolloClient();
  return useCallback((postId: string) => {
    void apolloClient.query({
      query: PostPreloadQuery,
      variables: { documentId: postId },
      fetchPolicy: 'cache-first',
      errorPolicy: 'ignore',
    });
  }, [apolloClient]);
}
