import { useApolloClient } from '@apollo/client/react';
import { getFragmentDocument } from '@/lib/generated/gql-codegen';

/**
 * Check the cache for a copy of the post with the PostsListWithVotes fragment, so that when you click through
 * a PostsItem, you can see the start of the post (the part of the text that was in the hover-preview) while
 * it loads the rest. If the post's excerpt hasn't loaded yet, this still returns the rest of the post (without
 * an excerpt), so that you can see the title and author.
 */
export function usePostPreload(documentId: string, sequenceId: string|null) {
  const apolloClient = useApolloClient();
  const postWithExcerpt = apolloClient.cache.readFragment({
    fragment: getFragmentDocument("PostsListWithVotes"),
    fragmentName: "PostsListWithVotes",
    id: 'Post:'+documentId,
  });
  const postWithoutExcerpt = apolloClient.cache.readFragment({
    fragment: getFragmentDocument("PostsListWithVotesWithoutExcerpt"),
    fragmentName: "PostsListWithVotesWithoutExcerpt",
    id: 'Post:'+documentId,
  });
  const postPreload = postWithExcerpt ?? (postWithoutExcerpt && { ...postWithoutExcerpt, contentsExcerpt: null });

  const sequencePreload = apolloClient.cache.readFragment({
    fragment: getFragmentDocument("SequencesPageFragment"),
    fragmentName: "SequencesPageFragment",
    id: 'Sequence:'+sequenceId,
  });

  return (sequencePreload && postPreload) ? {
    ...postPreload,
    sequence: sequencePreload,
  } : postPreload;
}
