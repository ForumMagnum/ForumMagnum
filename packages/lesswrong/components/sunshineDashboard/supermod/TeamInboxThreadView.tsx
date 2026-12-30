import React, { useMemo, useState } from 'react';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import ConversationContents from '@/components/messaging/ConversationContents';
import { Link } from '@/lib/reactRouterWrapper';
import { postGetPageUrl } from '@/lib/collections/posts/helpers';
import { commentGetPageUrl } from '@/lib/collections/comments/helpers';
import { extractRejectionReasonSummary } from '@/lib/rejectionReasonSummary';
import LLMScoreBadge from './LLMScoreBadge';
import ModerationSidebarSection from './ModerationSidebarSection';
import ModerationSectionTitle from './ModerationSectionTitle';
import type { InboxAction } from './inboxReducer';
import { isTeamInboxThreadOpen, type TeamInboxThread } from './teamInboxThreads';
import { useTeamInboxThreadUpdates } from './useTeamInboxThreadUpdates';

interface AppealedContentInfo {
  _id: string;
  label: string;
  url: string;
  html: string | null | undefined;
  evaluations: AutomatedContentEvaluationsFragment | null;
  rejectedReason: string | null;
  isRejected: boolean;
  contentType: 'Post' | 'Comment';
}

function getAppealedContentInfo({ post, comment, status }: RejectionAppealsModerationInfo): AppealedContentInfo | null {
  const isRejected = status !== 'approved';
  const rejectedPrefix = isRejected ? 'Rejected ' : '';
  if (post) {
    return {
      _id: post._id,
      label: `${rejectedPrefix}Post: ${post.title}`,
      url: postGetPageUrl(post),
      html: post.contents?.html,
      evaluations: post.automatedContentEvaluations,
      rejectedReason: post.rejectedReason,
      isRejected,
      contentType: 'Post',
    };
  }
  if (comment) {
    return {
      _id: comment._id,
      label: `${rejectedPrefix}Comment on ${comment.post?.title ?? 'unknown post'}`,
      url: commentGetPageUrl(comment),
      html: comment.contents?.html,
      evaluations: comment.automatedContentEvaluations,
      rejectedReason: comment.rejectedReason,
      isRejected,
      contentType: 'Comment',
    };
  }
  return null;
}

function getThreadAppealedContent({ appeal }: TeamInboxThread): AppealedContentInfo | null {
  return appeal && getAppealedContentInfo(appeal);
}

const AppealedContent = ({ appeal }: { appeal: RejectionAppealsModerationInfo }) => {
  const content = getAppealedContentInfo(appeal);
  const rejectedReason = content?.rejectedReason;
  const reasonSummary = useMemo(
    () => rejectedReason ? extractRejectionReasonSummary(rejectedReason)[0] : undefined,
    [rejectedReason]
  );

  return <>
    <div className="mb-3 border-l-[3px] border-primary-main bg-primary-translucent px-2.5 py-2">
      <ModerationSectionTitle>Appeal</ModerationSectionTitle>
      <div className="mt-1 text-[15px] leading-[1.5] wrap-anywhere whitespace-pre-wrap text-grey-900">{appeal.explanation}</div>
    </div>
    {content && <div className="mb-1.5 flex items-center gap-3 text-[14px]">
      <Link to={content.url}>{content.label}</Link>
      <LLMScoreBadge
        documentId={content._id}
        automatedContentEvaluations={content.evaluations}
        contentHtml={content.html ?? ''}
        contentType={content.contentType}
        showWhenEmpty
      />
    </div>}
    {content?.isRejected && reasonSummary && <div className="text-[13px]"><strong>{reasonSummary}</strong></div>}
  </>;
};

function getThreadLabel(thread: TeamInboxThread): string {
  const title = getThreadAppealedContent(thread)?.label ?? thread.conversation.title ?? 'Untitled conversation';
  return isTeamInboxThreadOpen(thread) ? title : `${title} (done)`;
}

const TeamInboxThreadContents = ({ thread, currentUser, dispatch }: {
  thread: TeamInboxThread;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const [keepOpenAfterReply, setKeepOpenAfterReply] = useState(false);
  const { setAwaitingModeratorReply, error } = useTeamInboxThreadUpdates(thread, dispatch);
  const { conversation, appeal } = thread;

  // A moderator's reply marks the conversation done on the server, unless they chose to keep it open.
  // Keeping it open applies to one reply at a time.
  const handleMessageSent = (message: messageListFragment) => {
    if (keepOpenAfterReply) {
      setKeepOpenAfterReply(false);
      void setAwaitingModeratorReply(true, false);
      return;
    }
    dispatch({
      type: 'UPDATE_THREAD',
      thread: { conversation: { ...conversation, awaitingModeratorReply: false, moderatorReplyWaitingSince: null, latestActivity: message.createdAt }, appeal },
      advanceFocus: false,
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {appeal && <div className="max-h-1/2 shrink-0 overflow-auto border-b border-grey-alpha/20 bg-paper pb-3">
        <AppealedContent appeal={appeal} />
      </div>}
      <div className="flex min-h-0 flex-1 flex-col bg-paper" key={conversation._id}>
        <ConversationContents
          conversation={conversation}
          currentUserId={currentUser._id}
          onMessageSent={handleMessageSent}
          showFullWidthMessages
          editorAccessory={<>
            <label className="mt-1.5 flex w-fit cursor-pointer items-center gap-1 text-[12px] text-grey-600 select-none">
              <Checkbox
                className="p-0 text-grey-500 [&_svg]:size-4"
                checked={keepOpenAfterReply}
                onChange={() => setKeepOpenAfterReply(!keepOpenAfterReply)}
                disableRipple
              />
              Keep open after replying
            </label>
            {error && <div className="mt-2 text-error-main" role="alert">{error}</div>}
          </>}
        />
      </div>
    </div>
  );
};

const TeamInboxThreadView = ({ threads, thread, onSelectThread, currentUser, dispatch }: {
  threads: TeamInboxThread[];
  thread: TeamInboxThread;
  onSelectThread: (conversationId: string) => void;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  return (
    <ModerationSidebarSection
      fillsAvailableSpace
      header={<>
        <ModerationSectionTitle>Moderator Inbox</ModerationSectionTitle>
        {threads.length > 1
          ? <select
            className="mx-0 mt-1.5 mb-3 block w-full p-1.5 type-comment text-[14px]"
            aria-label="Select conversation"
            value={thread.conversation._id}
            onChange={event => onSelectThread(event.target.value)}
          >
            {threads.map(option => <option key={option.conversation._id} value={option.conversation._id}>{getThreadLabel(option)}</option>)}
          </select>
          : !getThreadAppealedContent(thread) && <h2 className="mx-0 mt-0 mb-3 text-[16px] leading-[1.4] font-medium wrap-anywhere">{getThreadLabel(thread)}</h2>}
      </>}
    >
      <TeamInboxThreadContents key={thread.conversation._id} thread={thread} currentUser={currentUser} dispatch={dispatch} />
    </ModerationSidebarSection>
  );
};

export default TeamInboxThreadView;
