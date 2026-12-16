import { useQuery } from "@/lib/crud/useQuery";
import { usePublishedPosts } from "./usePublishedPosts";
import { gql } from "@/lib/generated/gql-codegen";
import { useMemo } from "react";
import { useHydrateModerationPostCache } from "./useHydrateModerationPostCache";

const SunshineCommentsListMultiQuery = gql(`
  query multiCommentModerationSidebarQuery($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SunshineCommentsList
      }
      totalCount
    }
  }
`);

const SunshineSequencesListMultiQuery = gql(`
  query multiSequenceModerationSidebarQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {
    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SunshineSequencesList
      }
      totalCount
    }
  }
`);

export function useModeratedUserContents(userId: string, contentLimit = 20) {
  const { posts: loadedPosts } = usePublishedPosts(userId, contentLimit, false);
  const posts = useMemo(() => loadedPosts ?? [], [loadedPosts]);
  const { data: commentsData, loading: commentsLoading } = useQuery(SunshineCommentsListMultiQuery, {
    variables: {
      selector: { sunshineNewUsersComments: { userId } },
      limit: contentLimit,
      enableTotal: false,
    },
    ssr: false,
  });

  const { data: sequencesData, loading: sequencesLoading } = useQuery(SunshineSequencesListMultiQuery, {
    variables: {
      selector: { sunshineNewUsersSequences: { userId } },
      limit: contentLimit,
      enableTotal: false,
    },
    ssr: false,
  });

  const comments = useMemo(() => [...(commentsData?.comments?.results ?? [])], [commentsData]);
  const sequences = useMemo(() => [...(sequencesData?.sequences?.results ?? [])], [sequencesData]);

  // In ModerationContentDetail, we embed a post page wrapper into the moderation detail view.
  // Hydrating the apollo cache here lets us avoid a loading spinner when going through a user's posts that way.
  useHydrateModerationPostCache(posts);

  return {
    posts,
    comments,
    sequences,
    loading: !loadedPosts || (commentsLoading && !commentsData) || (sequencesLoading && !sequencesData),
  };
}
