import React from 'react';
import { userIsAllowedToComment } from '../../lib/collections/users/helpers';
import { useCurrentUser } from '../common/withUser';
import CommentsNewForm, { CommentsNewFormProps } from './CommentsNewForm';
import { userIsAdmin } from '../../lib/vulcan-users/permissions';
import CantCommentExplanation from "./CantCommentExplanation";
import CommentPool from "./CommentPool/CommentPool";
import { singleLineInitialStates } from "./CommentPool/standardInitialStates";
import PostsPageCrosspostComments from "../posts/PostsPage/PostsPageCrosspostComments";
import { userIsPostCoauthor } from '@/lib/collections/posts/helpers';

const DebateCommentsListSection = ({post, totalComments, comments, newForm=true, newFormProps={}}: {
  post: PostsDetails,
  totalComments: number,
  comments: CommentsList[],
  newForm: boolean,
  newFormProps?: Partial<CommentsNewFormProps>,
}) => {
  const currentUser = useCurrentUser();
  const highlightDate = post?.lastVisitedAt ? new Date(post.lastVisitedAt) : undefined;

  const postAuthor = post.user;
  const commentingPermission = userIsAllowedToComment(currentUser, post, postAuthor, false);

  const userIsDebateParticipant =
    currentUser
    && post?.debate
    && (currentUser._id === postAuthor?._id || userIsPostCoauthor(currentUser, post));

  return (
    <div className="relative mx-auto mt-2.5 mb-[5px] max-w-[720px] font-normal type-content-numerals">
      <div id="comments"/>

      {newForm
        && (!currentUser || !post || commentingPermission.canComment)
        && (!post?.draft || userIsDebateParticipant || userIsAdmin(currentUser))
        && (
        <div id={`posts-debate-thread-new-comment`} className="relative mb-[1.3em] rounded-sm border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] print:hidden">
          <div className="mt-3 pl-3 type-body2 font-semibold">New Comment</div>
          <CommentsNewForm
            post={post}
            interactionType="comment"
            {...newFormProps}
          />
        </div>
      )}
      {currentUser && post && !commentingPermission.canComment &&
        <CantCommentExplanation reason={commentingPermission.reason}/>
      }
      <div>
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
