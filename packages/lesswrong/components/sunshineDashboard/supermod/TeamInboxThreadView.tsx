import React, { useMemo, useState } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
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

const styles = defineStyles('TeamInboxThreadView', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  appealSection: {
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
    marginBottom: 6,
  },
  // The appellant's own words lead the section, ahead of the content they dispute
  appealMessage: {
    marginBottom: 12,
    padding: '8px 10px',
    borderLeft: `3px solid ${theme.palette.primary.main}`,
    backgroundColor: theme.palette.background.primaryTranslucent,
  },
  explanation: {
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    marginTop: 4,
    fontSize: 15,
    lineHeight: 1.5,
    color: theme.palette.grey[900],
  },
  rejectionReason: {
    fontSize: 13,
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
  const classes = useStyles(styles);
  const content = getAppealedContentInfo(appeal);
  const rejectedReason = content?.rejectedReason;
  const reasonSummary = useMemo(
    () => rejectedReason ? extractRejectionReasonSummary(rejectedReason)[0] : undefined,
    [rejectedReason]
  );

  return <>
    <div className={classes.appealMessage}>
      <ModerationSectionTitle>Appeal</ModerationSectionTitle>
      <div className={classes.explanation}>{appeal.explanation}</div>
    </div>
    {content && <div className={classes.appealedContent}>
      <Link to={content.url}>{content.label}</Link>
      <LLMScoreBadge
        documentId={content._id}
        automatedContentEvaluations={content.evaluations}
        contentHtml={content.html ?? ''}
        contentType={content.contentType}
        showWhenEmpty
      />
    </div>}
    {content?.isRejected && reasonSummary && <div className={classes.rejectionReason}><strong>{reasonSummary}</strong></div>}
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
  const classes = useStyles(styles);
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
    <div className={classes.root}>
      {appeal && <div className={classes.appealSection}>
        <AppealedContent appeal={appeal} />
      </div>}
      <div className={classes.conversation} key={conversation._id}>
        <ConversationContents
          conversation={conversation}
          currentUserId={currentUser._id}
          onMessageSent={handleMessageSent}
          showFullWidthMessages
          editorAccessory={<>
            <label className={classes.keepOpenLabel}>
              <Checkbox
                className={classes.keepOpenCheckbox}
                checked={keepOpenAfterReply}
                onChange={() => setKeepOpenAfterReply(!keepOpenAfterReply)}
                disableRipple
              />
              Keep open after replying
            </label>
            {error && <div className={classes.error} role="alert">{error}</div>}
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
  const classes = useStyles(styles);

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
            onChange={event => onSelectThread(event.target.value)}
          >
            {threads.map(option => <option key={option.conversation._id} value={option.conversation._id}>{getThreadLabel(option)}</option>)}
          </select>
          : !getThreadAppealedContent(thread) && <h2 className={classes.title}>{getThreadLabel(thread)}</h2>}
      </>}
    >
      <TeamInboxThreadContents key={thread.conversation._id} thread={thread} currentUser={currentUser} dispatch={dispatch} />
    </ModerationSidebarSection>
  );
};

export default TeamInboxThreadView;
