import React from 'react';
import { useHover } from '../common/withHover';
import { Link } from '../../lib/reactRouterWrapper';
import { commentGetPageUrlFromIds } from '../../lib/collections/comments/helpers';
import classNames from 'classnames';
import LWPopper from "../common/LWPopper";
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";
import FormatDate from "../common/FormatDate";

const SCORE_TITLE_FORMAT_CLASSES = "mr-2 inline-block w-[30px] text-center";

const CommentKarmaWithPreview = ({comment, displayTitle, reviewedAt}: {
  comment: CommentsListWithParentMetadata,
  displayTitle: boolean,
  reviewedAt?: Date
}) => {
  const { hover, anchorEl, eventHandlers } = useHover();
  if (!comment) return null 

  return <span className={classNames("mr-2 whitespace-nowrap", displayTitle && "block")} {...eventHandlers}>
    <Link className={classNames(
      (!reviewedAt || new Date(comment.postedAt) > reviewedAt) && "text-primary-main",
      (!reviewedAt || new Date(comment.postedAt) > reviewedAt) && !comment.deleted && "font-semibold",
      comment.deleted && "font-normal opacity-60",
      !comment.deleted && !(!reviewedAt || new Date(comment.postedAt) > reviewedAt) && "text-grey-900",
    )}
      to={commentGetPageUrlFromIds({postId: comment.postId, commentId: comment._id, postSlug: ""})}
    >
      {displayTitle && <span className={SCORE_TITLE_FORMAT_CLASSES}>
        <FormatDate date={comment.postedAt} />
      </span>}
      <span className={classNames(displayTitle && SCORE_TITLE_FORMAT_CLASSES)}>
        {comment.baseScore} 
      </span>
      {displayTitle && comment.post?.title }
    </Link>
    <LWPopper
        open={hover}
        anchorEl={anchorEl}
        placement={displayTitle ? "right-start" : "bottom-start"}
      >
      <div className="max-h-[50vh] max-w-[600px] overflow-auto">
        <CommentPool treeOptions={{showPostTitle: true}} comments={[comment]} getInitialStates={standardInitialStates({ forceUnCollapsed: true })}/>
      </div>
    </LWPopper>
  </span>
}

export default CommentKarmaWithPreview;


