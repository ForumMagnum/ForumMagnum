import React from 'react';
import QuestionAnswerIcon from '@/lib/vendor/@material-ui/icons/src/QuestionAnswer';
import classNames from 'classnames';
import LWTooltip from "../../common/LWTooltip";

const CommentDiscussionIcon = ({comment, small = false}: {
  comment: CommentsList,
  small?: boolean,
}) => {
  if (comment.tagCommentType !== "SUBFORUM" || comment.topLevelCommentId) return null

  return (
    <LWTooltip title="Discussion">
      <QuestionAnswerIcon className={classNames(
        "relative text-grey-500",
        small ? "top-0.5 mr-1.5 size-[15px]" : "top-[3px] mr-2 size-5",
      )} />
    </LWTooltip>
  )
}

export default CommentDiscussionIcon;


