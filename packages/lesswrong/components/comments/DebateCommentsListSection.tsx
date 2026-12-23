import React from 'react';
import { userCanOverrideCommentingRestrictions, userIsAllowedToComment } from '../../lib/collections/users/helpers';
import { useCurrentUser } from '../common/withUser';
import classNames from 'classnames';
import CommentsNewForm, { CommentsNewFormProps } from './CommentsNewForm';
import { userIsAdmin } from '../../lib/vulcan-users/permissions';
import CantCommentExplanation from "./CantCommentExplanation";
import CommentPool from "./CommentPool/CommentPool";
import { singleLineInitialStates } from "./CommentPool/standardInitialStates";
import PostsPageCrosspostComments from "../posts/PostsPage/PostsPageCrosspostComments";
import { userIsPostCoauthor } from '@/lib/collections/posts/helpers';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

export const NEW_COMMENT_MARGIN_BOTTOM = "1.3em"

const styles = defineStyles("DebateCommentsListSection", (theme: ThemeType) => ({
  root: {
    fontWeight: 400,
    margin: "10px auto 5px auto",
    ...theme.typography.commentStyle,
    position: "relative"
  },
  maxWidthRoot: {
    maxWidth: 720,
  },
  inline: {
    display: 'inline',
    color: theme.palette.text.secondary,
  },
  clickToHighlightNewSince: {
    display: 'inline',
    color: theme.palette.text.secondary,
    "@media print": { display: "none" },
  },
  button: {
    color: theme.palette.lwTertiary.main,
  },
  newComment: {
    border: theme.palette.border.commentBorder,
    position: 'relative',
    borderRadius: 3,
    marginBottom: NEW_COMMENT_MARGIN_BOTTOM,
    "@media print": {
      display: "none"
    }
  },
  newCommentLabel: {
    paddingLeft: 12,
    ...theme.typography.commentStyle,
    ...theme.typography.body2,
    fontWeight: 600,
    marginTop: 12
  },
  newCommentSublabel: {
    paddingLeft: 12,
    ...theme.typography.commentStyle,
    color: theme.palette.grey[600],
    fontStyle: 'italic',
    marginTop: 4,
  },
  debateCommentsList: {}
}))

const DebateCommentsListSection = ({post, totalComments, comments, newForm=true, newFormProps={}}: {
  post: PostsDetails,
  totalComments: number,
  comments: CommentsList[],
  newForm: boolean,
  newFormProps?: Partial<CommentsNewFormProps>,
}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser();
  const highlightDate = post?.lastVisitedAt ? new Date(post.lastVisitedAt) : undefined;

  const postAuthor = post.user;
  const canOverrideRestrictions = userCanOverrideCommentingRestrictions(currentUser);
  const commentingPermission = userIsAllowedToComment(currentUser, post, postAuthor, false);

  const userIsDebateParticipant =
    currentUser
    && post?.debate
    && (currentUser._id === postAuthor?._id || userIsPostCoauthor(currentUser, post));

  return (
    <div className={classNames(classes.root, classes.maxWidthRoot)}>
      <div id="comments"/>

      {newForm
        && (!currentUser || !post || commentingPermission.canComment || canOverrideRestrictions)
        && (!post?.draft || userIsDebateParticipant || userIsAdmin(currentUser))
        && (
        <div id={`posts-debate-thread-new-comment`} className={classes.newComment}>
          <div className={classes.newCommentLabel}>New Comment</div>
          <CommentsNewForm
            post={post}
            interactionType="comment"
            {...newFormProps}
          />
        </div>
      )}
      {currentUser && post && !commentingPermission.canComment && !canOverrideRestrictions &&
        <CantCommentExplanation reason={commentingPermission.reason}/>
      }
      <div className={classes.debateCommentsList}>
        <CommentPool
          treeOptions={{
            highlightDate: highlightDate ?? undefined,
            post: post,
            postPage: true,
            showCollapseButtons: true,
            hideParentCommentToggle: true,
          }}
          getInitialStates={singleLineInitialStates}
          totalComments={totalComments}
          comments={comments}
          expandAllOnSearch
        />
      </div>
      <PostsPageCrosspostComments />
    </div>
  );
}

export default DebateCommentsListSection;



