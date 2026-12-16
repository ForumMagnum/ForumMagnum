import { useCallback, useState } from 'react';
import { useMessages } from '@/components/common/withMessages';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import { MANUAL_FLAG_ALERT } from '@/lib/collections/moderatorActions/constants';
import { userGetProfileUrl } from '@/lib/collections/users/helpers';
import type { InboxAction } from './inboxReducer';

const PostsListUpdateMutation = gql(`
  mutation updatePostPostReviewActions($selector: SelectorInput!, $data: UpdatePostDataInput!) {
    updatePost(selector: $selector, data: $data) {
      data {
        ...PostsList
      }
    }
  }
`);

const ModeratorActionsCreateMutation = gql(`
  mutation createModeratorActionPostReviewActions($data: CreateModeratorActionDataInput!) {
    createModeratorAction(data: $data) {
      data {
        _id
      }
    }
  }
`);

const CONFIRMATION_MS = 250;

type ReviewFeedback = {
  postId: string;
  choice: 'personal' | 'frontpage';
  status: 'saving' | 'saved';
};

export type PostReviewActions = ReturnType<typeof usePostReviewActions>;

export function usePostReviewActions(
  post: SunshinePostsList | null,
  currentUser: UsersCurrent,
  dispatch: React.Dispatch<InboxAction>,
  fullscreen: boolean,
) {
  const [updatePost] = useMutation(PostsListUpdateMutation);
  const [createModeratorAction] = useMutation(ModeratorActionsCreateMutation);

  const { flash } = useMessages();
  const [feedback, setFeedback] = useState<ReviewFeedback | null>(null);

  const setFrontpage = async (frontpageDate: Date | null) => {
    if (!post || feedback) return;
    const postId = post._id;
    const choice = frontpageDate ? 'frontpage' : 'personal';
    if (fullscreen) setFeedback({ postId, choice, status: 'saving' });
    else dispatch({ type: 'REMOVE_POST', postId });

    try {
      const { data } = await updatePost({
        variables: {
          selector: { _id: postId },
          data: { frontpageDate, reviewedByUserId: currentUser._id, authorIsUnreviewed: false },
        },
      });
      if (!fullscreen) return;
      if (data?.updatePost?.data?._id !== postId) throw new Error('Post update was not confirmed');
      setFeedback({ postId, choice, status: 'saved' });
      await new Promise(resolve => setTimeout(resolve, CONFIRMATION_MS));
      dispatch({ type: 'REMOVE_POST', postId });
    } catch (error) {
      flash({ messageString: `Could not save classification: ${error instanceof Error ? error.message : String(error)}`, type: 'error' });
    } finally {
      if (fullscreen) setFeedback(null);
    }
  };

  const moveToDraft = useCallback(async () => {
    if (!post) return;
    if (confirm("Are you sure you want to move this post to the author's draft?")) {
      window.open(userGetProfileUrl(post.user), '_blank');
      dispatch({ type: 'REMOVE_POST', postId: post._id });
      await updatePost({
        variables: {
          selector: { _id: post._id },
          data: {
            draft: true,
          },
        },
      });
    }
  }, [post, updatePost, dispatch]);

  const user = post?.user;
  const lastManualFlag = user?.moderatorActions?.find(action => action.type === MANUAL_FLAG_ALERT);
  const isUserAlreadyFlagged = !!(user?.needsReview || lastManualFlag?.active);

  const flagUser = useCallback(async () => {
    if (!post || isUserAlreadyFlagged) return;

    if (post.user) {
      dispatch({
        type: 'UPDATE_POST',
        postId: post._id,
        fields: {
          user: {
            ...post.user,
            needsReview: true,
          },
        },
      });
    }

    await createModeratorAction({
      variables: {
        data: {
          type: MANUAL_FLAG_ALERT,
          userId: post.userId,
        },
      },
    });
  }, [post, isUserAlreadyFlagged, createModeratorAction, dispatch]);

  return {
    feedback: feedback?.postId === post?._id ? feedback : null,
    reviewing: !!feedback,
    markAsPersonal: () => setFrontpage(null),
    markAsFrontpage: () => setFrontpage(new Date()),
    isUserAlreadyFlagged,
    moveToDraft,
    flagUser,
  };
}

