import React from 'react';
import { SunshineNewUserCommentItem } from "./SunshineNewUserCommentItem";

const SunshineNewUserCommentsList = ({comments, user}: {
  comments?: Array<CommentsListWithParentMetadata>,
  user: SunshineUsersList
}) => {
  if (!comments) return null;

  const newComments = user.reviewedAt ? comments.filter(comment => comment.postedAt > user.reviewedAt!) : comments;

  return (
    <div className="mt-2 flex flex-col flex-wrap items-start justify-between">
      {newComments.length > 0 && newComments.map(comment => <SunshineNewUserCommentItem key={`sunshine-new-user-${comment._id}`} comment={comment} />)}
    </div>
  )
}

export default SunshineNewUserCommentsList


