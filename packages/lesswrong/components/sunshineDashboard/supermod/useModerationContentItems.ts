import { useMemo } from 'react';
import { useModeratedUserContents } from '@/components/hooks/useModeratedUserContents';
import { getModerationContentItems } from './helpers';

/** The detail view and keyboard handler index into the same list, so both build it here */
export function useModerationContentItems(user: SunshineUsersList | null) {
  const contents = useModeratedUserContents(user?._id ?? '');
  const { posts, coauthoredPosts, comments } = contents;

  const contentItems = useMemo(
    () => user ? getModerationContentItems(user, { posts, coauthoredPosts, comments }) : [],
    [user, posts, coauthoredPosts, comments],
  );

  return { ...contents, contentItems };
}
