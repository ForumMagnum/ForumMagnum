import React from 'react';
import { AnalyticsContext } from '../../lib/analyticsEvents';
import { useCommentBox } from '../hooks/useCommentBox';
import { useDialog } from '../common/withDialog';
import { useCurrentUser } from '../common/withUser';
import ReviewPostForm from "./ReviewPostForm";
import LoginPopup from "../users/LoginPopup";

const ReviewPostButton = ({post, reviewMessage="Review", year}: {
  post: PostsBase,
  reviewMessage?: any,
  year: string
}) => {
  const currentUser = useCurrentUser();
  const { openCommentBox } = useCommentBox();
  const { openDialog } = useDialog();

  const handleClick = () => {
    if (currentUser) {
      openCommentBox({
        commentBox: ({onClose}) => <ReviewPostForm
          onClose={onClose}
          post={post}
        />
      });
    } else {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose} />
      });
    }
  }

  return (
    <AnalyticsContext pageElementContext="reviewPostButton">
      <span onClick={handleClick} className="mr-3 ml-2 cursor-pointer type-body2 type-comment text-[1rem] text-lw-tertiary-main hover:opacity-80">
        {reviewMessage}
      </span>
    </AnalyticsContext>
  )
}

export default ReviewPostButton;


