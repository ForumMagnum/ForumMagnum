import React from 'react';
import DescriptionIcon from '@/lib/vendor/@material-ui/icons/src/Description'
import MessageIcon from '@/lib/vendor/@material-ui/icons/src/Message'
import classNames from "classnames";

const ICON_CLASSES = "relative top-[3px] h-[13px] text-grey-500";

export const FirstContentIcons = ({user}: {
  user: SunshineUsersList,
}) => {
  const showPostIcon = user.postCount > 0 && !user.reviewedByUserId
  const showCommentIcon = user.commentCount > 0 && !user.reviewedByUserId
  return <span>
    {showPostIcon && <DescriptionIcon className={ICON_CLASSES}/>}
    {showCommentIcon && <MessageIcon className={classNames(ICON_CLASSES, showPostIcon && "-ml-1.5")}/>}
  </span>;
}

export default FirstContentIcons


