import { useApolloClient } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';

// These use PostsListWithVotes and SequencesPageFragment by name rather than
// importing them, because that would put the source of all of the other fragments
// in the same files in the JS of post pages.
const PostPreloadFragment = gql(`
  fragment PostPreload on Post {
    ...PostsListWithVotes
  }
`);

const SequencePreloadFragment = gql(`
  fragment SequencePreload on Sequence {
    ...SequencesPageFragment
  }
`);

/**
 * Check the cache for a copy of the post with the PostsListWithVotes fragment, so that when you click through
 * a PostsItem, you can see the start of the post (the part of the text that was in the hover-preview) while
 * it loads the rest.
 */
export function usePostPreload(documentId: string, sequenceId: string|null) {
  const apolloClient = useApolloClient();
  const postPreload = apolloClient.cache.readFragment<PostsListWithVotes>({
    fragment: PostPreloadFragment,
    fragmentName: "PostPreload",
    id: 'Post:'+documentId,
  });

  const sequencePreload = apolloClient.cache.readFragment<SequencesPageFragment>({
    fragment: SequencePreloadFragment,
    fragmentName: "SequencePreload",
    id: 'Sequence:'+sequenceId,
  });

  return (sequencePreload && postPreload) ? {
    ...postPreload,
    sequence: sequencePreload,
  } : postPreload;
}
