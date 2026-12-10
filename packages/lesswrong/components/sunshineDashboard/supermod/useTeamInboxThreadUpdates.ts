import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import type { InboxAction } from './inboxReducer';
import type { TeamInboxThread } from './teamInboxThreads';

const UpdateRejectionAppealMutation = gql(`
  mutation updateRejectionAppealTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateRejectionAppealDataInput!) {
    updateRejectionAppeal(selector: $selector, data: $data) {
      data {
        ...RejectionAppealsModerationInfo
      }
    }
  }
`);

const UpdateTeamInboxConversationMutation = gql(`
  mutation updateConversationTeamInboxThreadUpdates($selector: SelectorInput!, $data: UpdateConversationDataInput!) {
    updateConversation(selector: $selector, data: $data) {
      data {
        ...TeamInboxConversation
      }
    }
  }
`);

export function useTeamInboxThreadUpdates({ conversation, appeal }: TeamInboxThread, dispatch: React.Dispatch<InboxAction>) {
  const [error, setError] = useState<string | null>(null);
  const [updateAppeal, { loading: resolving }] = useMutation(UpdateRejectionAppealMutation);
  const [updateConversation, { loading: updatingConversation }] = useMutation(UpdateTeamInboxConversationMutation);

  const resolveAppeal = async (status: 'approved' | 'denied') => {
    if (!appeal) return;
    setError(null);
    try {
      const { data } = await updateAppeal({ variables: { selector: { _id: appeal._id }, data: { status } } });
      const updatedAppeal = data?.updateRejectionAppeal?.data;
      if (!updatedAppeal?.conversation) throw new Error('The review update returned no conversation. Please reload and try again.');
      // Resolving a review also marks its conversation done
      dispatch({
        type: 'UPDATE_THREAD',
        thread: {
          conversation: updatedAppeal.conversation,
          appeal: updatedAppeal,
        },
        advanceFocus: true,
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to resolve this review. Please try again.');
    }
  };

  const setAwaitingModeratorReply = async (awaitingModeratorReply: boolean, advanceFocus: boolean) => {
    setError(null);
    try {
      const { data } = await updateConversation({ variables: { selector: { _id: conversation._id }, data: { awaitingModeratorReply } } });
      const updatedConversation = data?.updateConversation?.data;
      if (!updatedConversation) throw new Error('The conversation update returned no data. Please reload and try again.');
      dispatch({
        type: 'UPDATE_THREAD',
        thread: { conversation: updatedConversation, appeal },
        advanceFocus,
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to update this conversation. Please try again.');
    }
  };

  return {
    resolveAppeal,
    setAwaitingModeratorReply,
    pending: resolving || updatingConversation,
    error,
  };
}
