import React, { useMemo } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import FormatDate from '@/components/common/FormatDate';
import { getDisplayedReasonForGroupAssignment } from './groupings';
import { isAwaitingReview } from '@/lib/collections/users/reviewGroups';
import { htmlToTextDefault } from '@/lib/htmlToText';
import { useModeratedUserContents } from '@/components/hooks/useModeratedUserContents';
import ReviewTriggerBadge from './ReviewTriggerBadge';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import ModerationUserRow from './ModerationUserRow';

const styles = defineStyles('ModerationInboxItem', (theme: ThemeType) => ({
  oldestPending: {
    color: 'light-dark(#8a5a00, #e0a526)',
  },
  postPreview: {
    display: 'flex',
    flexDirection: 'row',
    gap: 8,
  },
  postTitle: {
    fontSize: 14,
    whiteSpace: 'nowrap',
  },
  postContents: {
    fontSize: 13,
    color: theme.palette.grey[600],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  commentContents: {
    fontSize: 13,
    color: theme.palette.grey[600],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  bioPreview: {
    fontSize: 13,
    color: theme.palette.grey[600],
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
}));

const PreloadUserContents = ({ user }: { user: SunshineUsersList }) => {
  useModeratedUserContents(user._id);
  return null;
};

const ContentPreview = ({ user }: { user: SunshineUsersList }) => {
  const classes = useStyles(styles);

  const { posts, comments } = useModeratedUserContents(user._id);
  
  const firstUnreviewedPost = useMemo(() => (
    posts
      .filter(post => isAwaitingReview(post, 'Posts'))
      .sort((a, b) => new Date(a.postedAt).getTime() - new Date(b.postedAt).getTime())
      .at(0)
  ), [posts]);

  const firstUnreviewedComment = useMemo(() => (
    comments
      .filter(comment => isAwaitingReview(comment, 'Comments'))
      .sort((a, b) => new Date(a.postedAt).getTime() - new Date(b.postedAt).getTime())
      .at(0)
  ), [comments]);

  if (firstUnreviewedPost) {
    return (
      <div className={classes.postPreview}>
        <div className={classes.postTitle}>{firstUnreviewedPost.title}</div>
        <div className={classes.postContents}>{htmlToTextDefault(firstUnreviewedPost.contents?.html ?? '')}</div>
      </div>
    );
  }

  if (firstUnreviewedComment) {
    return (
      <div className={classes.commentContents}>{htmlToTextDefault(firstUnreviewedComment.contents?.html ?? '')}</div>
    );
  }
  
  return null;
};

const ModerationInboxItem = ({
  user,
  reviewGroup,
  isFocused,
  onOpen,
}: {
  user: SunshineUsersList;
  reviewGroup: ReviewGroup;
  isFocused: boolean;
  onOpen: () => void;
}) => {
  const classes = useStyles(styles);

  const likelyReviewTrigger = getDisplayedReasonForGroupAssignment(user);

  return (
    <ModerationUserRow
      user={user}
      age={user.oldestPendingContentAt && <span className={classes.oldestPending}>
        <FormatDate date={user.oldestPendingContentAt} tooltip="Age of their oldest content awaiting review" />
      </span>}
      badges={<>
        {likelyReviewTrigger && (
          <ReviewTriggerBadge badge={likelyReviewTrigger} />
        )}
        {!!user.rejectedContentCount && (
          <ReviewTriggerBadge badge={`${user.rejectedContentCount} Rejected`} />
        )}
        <ConcurrentModeratorChangeIndicator documentId={user._id} variant="badge" />
      </>}
      isFocused={isFocused}
      onOpen={onOpen}
    >
      {reviewGroup === 'newContent'
        ? <ContentPreview user={user} />
        : <PreloadUserContents user={user} />
      }
      {reviewGroup === 'maybeSpam' && (
        <div className={classes.bioPreview}>{htmlToTextDefault(user.htmlBio)}</div>
      )}
    </ModerationUserRow>
  );
};

export default ModerationInboxItem;
