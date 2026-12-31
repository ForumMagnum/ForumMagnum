import React from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import DoneIcon from '@/lib/vendor/@material-ui/icons/src/Done';
import DeleteIcon from '@/lib/vendor/@material-ui/icons/src/Delete';
import { Link } from '@/lib/reactRouterWrapper';
import FormatDate from '@/components/common/FormatDate';
import UsersName from '@/components/users/UsersName';
import CommentPool from '@/components/comments/CommentPool/CommentPool';
import { standardInitialStates } from '@/components/comments/CommentPool/standardInitialStates';
import PostsPageWrapper from '@/components/posts/PostsPage/PostsPageWrapper';
import KeystrokeDisplay from './KeystrokeDisplay';
import ModerationCommentPostContext from './ModerationCommentPostContext';
import ModerationUserBioColumn from './ModerationUserBioColumn';
import type { InboxAction } from './inboxReducer';
import { getReportSubject } from './reports';
import { useReportActions } from './useReportActions';
import { EMPTY_PANEL_CLASSES, TOOLBAR_BUTTON_CLASSES, TOOLBAR_BUTTON_ICON_CLASSES } from './supermodClasses';

const ROOT_CLASSES = "flex h-full flex-col overflow-hidden";

const ReportedContent = ({ report }: { report: UnclaimedReportsList }) => {
  const { comment, post, reportedUser } = report;

  if (comment) {
    return <div className="[&_.comments-node]:border-t-0 [&_.comments-node]:border-r-0 [&_.comments-node]:border-l-0">
      {comment.postId && <ModerationCommentPostContext postId={comment.postId} showOpeningText={!comment.parentCommentId} />}
      <CommentPool
        treeOptions={{
          post: comment.post ?? undefined,
          tag: comment.tag ?? undefined,
          showPostTitle: !comment.postId,
        }}
        comments={[comment]}
        getInitialStates={standardInitialStates({ forceUnCollapsed: true })}
        showParentDefault
      />
    </div>;
  }
  if (post) {
    return <div className="bg-page-active-area-background pt-12">
      <PostsPageWrapper documentId={post._id} sequenceId={null} embedded />
    </div>;
  }
  if (reportedUser) {
    return <div className="p-4">
      <ModerationUserBioColumn user={reportedUser} />
    </div>;
  }
  return null;
};

const ModerationReportView = ({
  report,
  currentUser,
  dispatch,
}: {
  report: UnclaimedReportsList | null;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const { markAsReviewed, deleteContent } = useReportActions(report, currentUser, dispatch);

  if (!report) {
    return (
      <div className={ROOT_CLASSES}>
        <div className={EMPTY_PANEL_CLASSES}>
          Select a report to review
        </div>
      </div>
    );
  }

  const subject = getReportSubject(report);

  return (
    <div className={ROOT_CLASSES}>
      <div className="shrink-0 border-b border-grey-alpha/20 bg-paper p-4">
        <div className="mb-2 flex items-center gap-2 text-[16px] font-medium">
          <span className="bg-grey-alpha/8 px-1.5 py-px text-[11px] font-normal text-grey-alpha/60">{subject.kind}</span>
          <Link to={subject.url}>{subject.title}</Link>
        </div>
        {subject.author && <div className="mb-1 text-[13px] text-grey-600">
          {subject.kind === 'User' ? 'User' : 'Author'}: <UsersName user={subject.author} />
          {' · '}
          {/* Opens in a new tab, since the inbox only reads the user param when it first loads */}
          <Link to={`/admin/supermod?user=${subject.author._id}`} target="_blank">Review user in Supermod</Link>
        </div>}
        {report.description && <div className="mt-3 mb-2 text-[15px] whitespace-pre-wrap italic">"{report.description}"</div>}
        <div className="mb-1 text-[13px] text-grey-600">
          Reported by <UsersName user={report.user} />, <FormatDate date={report.createdAt} /> ago
          {report.reportedAsSpam && <span className="font-medium text-error-main"> · Reported as spam</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={markAsReviewed} className={TOOLBAR_BUTTON_CLASSES}>
            <DoneIcon className={TOOLBAR_BUTTON_ICON_CLASSES} />
            Mark Reviewed
            <KeystrokeDisplay keystroke="R" withMargin />
          </Button>
          {(report.comment || report.post) && <Button onClick={deleteContent} className={TOOLBAR_BUTTON_CLASSES}>
            <DeleteIcon className={TOOLBAR_BUTTON_ICON_CLASSES} />
            Delete {report.comment ? 'Comment' : 'Post'} (Spam)
            <KeystrokeDisplay keystroke="D" withMargin />
          </Button>}
        </div>
      </div>
      <div className="flex-1 overflow-auto bg-paper" key={report._id}>
        <ReportedContent report={report} />
      </div>
    </div>
  );
};

export default ModerationReportView;
