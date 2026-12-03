import { useCallback } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { useCurrentUser } from '../common/withUser';
import { usePrefetchRoute } from '@/lib/routeUtil';
import { ALL_TIME_POSTS_LIMIT, getAllPostsBaseTerms, getAllPostsSettings } from './allPostsQueryParams';
import { prefetchPostsList } from './usePostsList';

function ignorePrefetchFailure() {}

export function getAllPostsUrl(query: Record<string, string>) {
  return `/allPosts?${new URLSearchParams(query)}`;
}

export function usePrefetchAllTimePosts() {
  const client = useApolloClient();
  const currentUser = useCurrentUser();
  const prefetchRoute = usePrefetchRoute();
  return useCallback((query: Record<string, string>) => {
    const settings = getAllPostsSettings(query, currentUser);
    if (settings.currentTimeframe !== 'allTime') {
      throw new Error(`usePrefetchAllTimePosts can't prefetch the "${settings.currentTimeframe}" timeframe`);
    }
    prefetchRoute(getAllPostsUrl(query), {full: true});
    void prefetchPostsList(client, {...getAllPostsBaseTerms(query, settings), limit: ALL_TIME_POSTS_LIMIT}).catch(ignorePrefetchFailure);
  }, [client, currentUser, prefetchRoute]);
}
