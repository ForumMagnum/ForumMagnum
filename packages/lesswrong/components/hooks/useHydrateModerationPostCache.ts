import { getFragmentDocument } from "@/lib/generated/gql-codegen";
import { useApolloClient } from "@apollo/client/react";
import { useEffect } from "react";

export function useHydrateModerationPostCache(posts: SunshinePostsList[]) {
  const apolloClient = useApolloClient();
  useEffect(() => {
    for (const post of posts) {
      const cacheEntryIdentifiers = {
        fragment: getFragmentDocument("PostsListWithVotes"),
        fragmentName: "PostsListWithVotes",
        id: 'Post:'+post._id,
      };
      
      const existingCacheEntry = apolloClient.cache.readFragment(cacheEntryIdentifiers);

      if (existingCacheEntry) {
        continue;
      }

      apolloClient.cache.writeFragment({
        ...cacheEntryIdentifiers,
        data: {
          ...post,
          bannedUserIds: null,
          podcastEpisode: null,
        },
        broadcast: false,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts]);
}
