import React from 'react';
import classNames from 'classnames';
import { HOVER_CLASSNAME } from './MultiToCLayout';
import { CommentsLink } from '../PostsPage/CommentsLink';
import ForumIcon from "../../common/ForumIcon";
import { defineStyles, useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("LWCommentCount", () => ({
  '@font-face': {
    fontFamily: "ETBookBold",
    src: "url('https://res.cloudinary.com/lesswrong-2-0/raw/upload/v1504470690/et-book-bold-line-figures_piiabg.woff') format('woff')",  
  },
}));

const COMMENTS_CLASSES = "mr-4 flex items-center text-grey-500";

export const LWCommentCount = ({answerCount, commentCount, label=true}: {
  answerCount?: number,
  commentCount?: number,
  label?: boolean,
}) => {
  useStyles(styles);
  return <div className="flex items-center text-grey-600">
    {typeof answerCount === 'number' && <CommentsLink anchor="#answers" className={classNames(
      COMMENTS_CLASSES,
      "type-body2 type-content-numerals",
    )}>
      <div className="mr-[7px] font-[family-name:ETBookBold] text-[24px] font-[900] text-grey-600">A</div>
      {answerCount}
    </CommentsLink>}
    <CommentsLink anchor="#comments" className={classNames(COMMENTS_CLASSES, "w-full type-body2 type-content-numerals")}>
      <ForumIcon icon="Comment" className="relative top-px mr-2 text-grey-500 [--icon-size:20px]" />
      {commentCount}
      {typeof answerCount !== 'number' && label && <span className={classNames(
        "ml-1.5 opacity-0 transition-opacity duration-300 ease-in-out",
        HOVER_CLASSNAME,
      )}>{commentCount === 1 ? 'Comment' : 'Comments'}</span>}
    </CommentsLink>
  </div>
}

export default LWCommentCount;


