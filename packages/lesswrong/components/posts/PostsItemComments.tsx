import React from 'react';
import classNames from 'classnames'
import CommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';

const PostsItemComments = ({commentCount, small, onClick, unreadComments, newPromotedComments}: {
  commentCount: number,
  small: boolean,
  onClick?: () => void,
  unreadComments: boolean,
  newPromotedComments: boolean,
}) => {
  let unreadCommentsClass =  "text-grey-alpha/22"
  if (unreadComments) { unreadCommentsClass = "text-secondary-light" }
  if (newPromotedComments) { unreadCommentsClass = "text-secondary-light" }

  return (
    <div className={small ? "relative top-1 h-6 w-5 shrink-0 text-[11px] [&_div]:-mt-0.5 [&_svg]:h-full" : "relative top-0.5 h-6 w-[26px] shrink-0 cursor-pointer [&_div]:-mt-[3px]"} onClick={onClick}>
      <CommentIcon className={classNames(
        "absolute top-1/2 right-1/2 size-[30px] translate-x-1/2 -translate-y-1/2",
        unreadCommentsClass,
      )}/>
      <div className="absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2 type-comment text-always-white lining-nums print:text-normal">
        { commentCount }
      </div>
    </div>
  )
}

export default PostsItemComments;


