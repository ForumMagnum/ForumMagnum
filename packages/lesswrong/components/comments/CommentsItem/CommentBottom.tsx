import { useForumType } from '@/components/hooks/useForumType';
import classNames from 'classnames';
import React from 'react';
import { hideUnreviewedAuthorCommentsSettings } from '@/lib/instanceSettings';
import { useCurrentTime } from '../../../lib/utils/timeUtil';
import { userCanDo } from '../../../lib/vulcan-users/permissions';
import { useFilteredCurrentUser } from '../../common/withUser';
import type { VotingProps } from '../../votes/votingProps';
import type { CommentTreeOptions } from '../commentTree';
import type { VotingSystem } from '@/lib/voting/votingSystemTypes';
import type { ContentItemBodyImperative } from '../../contents/contentBodyUtil';
import { userCanOverrideCommentingRestrictions, userIsAllowedToComment } from '../../../lib/collections/users/helpers';
import CommentBottomCaveats from "./CommentBottomCaveats";
import { commentGetPageUrlFromIds } from '@/lib/collections/comments/helpers';
import { Link } from '@/lib/reactRouterWrapper';
import { commentBottomComponents } from '@/lib/voting/votingSystemComponents';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("CommentBottom", (theme: ThemeType) => ({
  bottom: {
    display: "flex",
    alignItems: "center",
    paddingBottom: 5,
    minHeight: 12,
    fontSize: 12,
  },
  leftSection: {
    display: "flex",
    alignItems: "center",
    columnGap: 8,
    flexWrap: "wrap",
  },
  rightSection: {
    display: "flex",
    alignItems: "center",
    columnGap: 8,
    marginLeft: "auto",
  },
  answer: {
    display: "flex",
    alignItems: "baseline",
  },
  editInContext: {
    ...theme.typography.body2,
    fontWeight: 450,
    color: theme.palette.lwTertiary.main,
    marginLeft: 8,
  },
}))

const CommentBottom = ({comment, treeOptions, votingSystem, voteProps, commentBodyRef, replyButton}: {
  comment: CommentsList,
  post: PostsMinimumInfo|undefined,
  treeOptions: CommentTreeOptions,
  votingSystem: VotingSystem
  voteProps: VotingProps<VoteableTypeClient>,
  commentBodyRef?: React.RefObject<ContentItemBodyImperative|null>|null,
  replyButton: React.ReactNode,
}) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const userCanReplyOnBlocked = useFilteredCurrentUser(u => userCanDo(u, 'comments.replyOnBlocked.all'));
  const userCanModerateAll = useFilteredCurrentUser(u => userCanDo(u, 'posts.moderate.all'));

  // FIXME userIsAllowedToComment depends on some post metadatadata that we
  // often don't want to include in fragments, producing a type-check error
  // here. We should do something more complicated to give client-side feedback
  // if you're banned.
  // @ts-ignore
  const userCanCommentOrLoggedOut = useFilteredCurrentUser(u => !u || userCanOverrideCommentingRestrictions(u) || userIsAllowedToComment(u, treeOptions.post ?? null, null, true).canComment);

  const now = useCurrentTime();
  const votingSystemName = votingSystem.name;
  const VoteBottomComponent = commentBottomComponents[votingSystemName]?.() ?? null;

  const blockedReplies = comment.repliesBlockedUntil && new Date(comment.repliesBlockedUntil) > now;

  const hideSince = hideUnreviewedAuthorCommentsSettings.get(forumType)
  const commentHidden = hideSince && new Date(hideSince) < new Date(comment.postedAt) &&
    comment.authorIsUnreviewed
  const showReplyButton = (
    !treeOptions.hideReply &&
    !comment.deleted &&
    (!blockedReplies || userCanReplyOnBlocked) &&
    userCanCommentOrLoggedOut &&
    (!commentHidden || userCanModerateAll)
  )
  const showEditInContext = treeOptions.showEditInContext;

  const showVoteBottom = !!VoteBottomComponent && !treeOptions.hideVoteBottom;
  const showRightSection = showVoteBottom || showEditInContext;

  return (
    <div className={classNames(
      classes.bottom,
      comment.answer && classes.answer,
    )}>
      <div className={classes.leftSection}>
        <CommentBottomCaveats comment={comment} />
        {showReplyButton && replyButton}
      </div>
      {showRightSection && (
        <div className={classes.rightSection}>
          {showVoteBottom && <VoteBottomComponent
            document={comment}
            hideKarma={treeOptions.post?.hideCommentKarma}
            collectionName="Comments"
            votingSystem={votingSystem}
            commentBodyRef={commentBodyRef}
            voteProps={voteProps}
          />}
          {showEditInContext && <Link
            to={commentGetPageUrlFromIds({commentId: comment._id, postId: comment.postId})}
            target="_blank" rel="noopener noreferrer"
            className={classes.editInContext}>
              Edit in context
          </Link>}
        </div>
      )}
    </div>
  );
}

export default CommentBottom;



