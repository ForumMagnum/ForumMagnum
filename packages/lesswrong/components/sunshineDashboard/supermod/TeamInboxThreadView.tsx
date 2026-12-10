import React, { useMemo, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import LWTooltip from '@/components/common/LWTooltip';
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

const UpdateRejectionAppealMutation = gql(`
  mutation updateRejectionAppealTeamInboxThreadView($selector: SelectorInput!, $data: UpdateRejectionAppealDataInput!) {
    updateRejectionAppeal(selector: $selector, data: $data) {
      data {
        ...RejectionAppealsModerationInfo
      }
    }
  }
`);

const UpdateTeamInboxConversationMutation = gql(`
  mutation updateConversationTeamInboxThreadView($selector: SelectorInput!, $data: UpdateConversationDataInput!) {
    updateConversation(selector: $selector, data: $data) {
      data {
        ...TeamInboxConversation
      }
    }
  }
`);

const styles = defineStyles('TeamInboxThreadView', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  actionsSection: {
    paddingBottom: 12,
    borderBottom: theme.palette.border.normal,
    backgroundColor: theme.palette.background.paper,
    flexShrink: 0,
    overflow: 'auto',
    maxHeight: '50%',
  },
  title: {
    margin: '0 0 12px',
    fontSize: 16,
    fontWeight: 500,
    lineHeight: 1.4,
    overflowWrap: 'anywhere',
  },
  selector: {
    ...theme.typography.commentStyle,
    display: 'block',
    width: '100%',
    margin: '6px 0 12px',
    padding: 6,
    fontSize: 14,
  },
  appealedContent: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    fontSize: 14,
    marginBottom: 12,
  },
  explanation: {
    whiteSpace: 'pre-wrap',
    margin: '12px 0',
  },
  buttonRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  button: {
    fontSize: 13,
    padding: '6px 12px',
    minWidth: 'auto',
  },
  conversation: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: theme.palette.background.paper,
  },
  error: {
    color: theme.palette.error.main,
    marginTop: 8,
  },
  statusNote: {
    fontSize: 12,
    color: theme.palette.grey[600],
  },
  keepOpenLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    width: 'fit-content',
    marginTop: 6,
    fontSize: 12,
    color: theme.palette.grey[600],
    cursor: 'pointer',
    userSelect: 'none',
  },
  keepOpenCheckbox: {
    padding: 0,
    color: theme.palette.grey[500],
    '& svg': {
      width: 16,
      height: 16,
    },
  },
}));

interface AppealedContentInfo {
  _id: string;
  label: string;
  url: string;
  html: string | null | undefined;
  evaluations: AutomatedContentEvaluationsFragment | null;
  rejectedReason: string | null;
  contentType: 'Post' | 'Comment';
}

function getAppealedContentInfo({ post, comment }: RejectionAppealsModerationInfo): AppealedContentInfo | null {
  if (post) {
    return {
      _id: post._id,
      label: `Post: ${post.title}`,
      url: postGetPageUrl(post),
      html: post.contents?.html,
      evaluations: post.automatedContentEvaluations,
      rejectedReason: post.rejectedReason,
      contentType: 'Post',
    };
  }
  if (comment) {
    return {
      _id: comment._id,
      label: `Comment on ${comment.post?.title ?? 'unknown post'}`,
      url: commentGetPageUrl(comment),
      html: comment.contents?.html,
      evaluations: comment.automatedContentEvaluations,
      rejectedReason: comment.rejectedReason,
      contentType: 'Comment',
    };
  }
  return null;
}

const AppealedContent = ({ appeal }: { appeal: RejectionAppealsModerationInfo }) => {
  const classes = useStyles(styles);
  const content = getAppealedContentInfo(appeal);
  const rejectedReason = content?.rejectedReason;
  const reasonSummary = useMemo(
    () => rejectedReason ? extractRejectionReasonSummary(rejectedReason)[0] : undefined,
    [rejectedReason]
  );
  if (!content) return null;

  const isRejected = appeal.status !== 'approved';
  const label = isRejected ? `Rejected ${content.label}` : content.label;

  return <>
    <div className={classes.appealedContent}>
      <Link to={content.url}>{label}</Link>
      <LLMScoreBadge
        documentId={content._id}
        automatedContentEvaluations={content.evaluations}
        contentHtml={content.html ?? ''}
        contentType={content.contentType}
        showWhenEmpty
      />
    </div>
    {isRejected && reasonSummary && <div><strong>{reasonSummary}</strong></div>}
    <div className={classes.explanation}><strong>Appeal:</strong> {appeal.explanation}</div>
  </>;
};

function getThreadLabel(thread: TeamInboxThread): string {
  const title = thread.conversation.title ?? 'Untitled conversation';
  return isTeamInboxThreadOpen(thread) ? title : `${title} (done)`;
}

const TeamInboxThreadContents = ({ thread, currentUser, dispatch }: {
  thread: TeamInboxThread;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const classes = useStyles(styles);
  const [error, setError] = useState<string | null>(null);
  const [keepOpenAfterReply, setKeepOpenAfterReply] = useState(false);
  const [updateAppeal, { loading: resolving }] = useMutation(UpdateRejectionAppealMutation);
  const [updateConversation, { loading: updatingConversation }] = useMutation(UpdateTeamInboxConversationMutation);
  const pending = resolving || updatingConversation;

  const { conversation, appeal } = thread;

  const isOpen = isTeamInboxThreadOpen(thread);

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
    <div className={classes.root}>
      <div className={classes.actionsSection}>
        {appeal && <AppealedContent appeal={appeal} />}
        <div className={classes.buttonRow}>
          {appeal && appeal.status === 'open'
            ? <>
              <LWTooltip title="Approving/publishing will send an automated message." placement="top">
                <Button
                  className={classes.button}
                  disabled={pending}
                  onClick={() => void resolveAppeal('approved')}
                >
                  Approve and publish
                </Button>
              </LWTooltip>
              <LWTooltip title="Dismissing will NOT notify the user" placement="top">
                <Button
                  className={classes.button}
                  disabled={pending}
                  onClick={() => void resolveAppeal('denied')}
                >
                  Dismiss
                </Button>
              </LWTooltip>
            </>
            : isOpen
              ? <Button className={classes.button} disabled={pending} onClick={() => void setAwaitingModeratorReply(false, true)}>Mark done</Button>
              : <>
                <Button className={classes.button} disabled={pending} onClick={() => void setAwaitingModeratorReply(true, false)}>Reopen</Button>
                <span className={classes.statusNote}>Done</span>
              </>}
        </div>
        {error && <div className={classes.error} role="alert">{error}</div>}
      </div>
      <div className={classes.conversation} key={conversation._id}>
        <ConversationContents
          conversation={conversation}
          currentUserId={currentUser._id}
          onMessageSent={handleMessageSent}
          showFullWidthMessages
          editorAccessory={<label className={classes.keepOpenLabel}>
            <Checkbox
              className={classes.keepOpenCheckbox}
              checked={keepOpenAfterReply}
              onChange={() => setKeepOpenAfterReply(!keepOpenAfterReply)}
              disableRipple
            />
            Keep open after replying
          </label>}
        />
      </div>
    </div>
  );
};

const TeamInboxThreadView = ({ threads, currentUser, dispatch }: {
  threads: TeamInboxThread[];
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const classes = useStyles(styles);
  // Kept by id, because answering a thread re-sorts the user's threads
  const [selectedConversationId, setSelectedConversationId] = useState(threads[0].conversation._id);
  const thread = threads.find(({ conversation }) => conversation._id === selectedConversationId) ?? threads[0];

  return (
    <ModerationSidebarSection
      fillsAvailableSpace
      header={<>
        <ModerationSectionTitle>Moderator Inbox</ModerationSectionTitle>
        {threads.length > 1
          ? <select
            className={classes.selector}
            aria-label="Select conversation"
            value={thread.conversation._id}
            onChange={event => setSelectedConversationId(event.target.value)}
          >
            {threads.map(option => <option key={option.conversation._id} value={option.conversation._id}>{getThreadLabel(option)}</option>)}
          </select>
          : !thread.appeal && <h2 className={classes.title}>{getThreadLabel(thread)}</h2>}
      </>}
    >
      <TeamInboxThreadContents key={thread.conversation._id} thread={thread} currentUser={currentUser} dispatch={dispatch} />
    </ModerationSidebarSection>
  );
};

export default TeamInboxThreadView;
