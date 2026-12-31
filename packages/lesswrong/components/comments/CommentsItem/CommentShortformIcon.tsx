import React from 'react';
import { commentGetPageUrlFromIds } from "../../../lib/collections/comments/helpers";
import { Link } from '../../../lib/reactRouterWrapper';
import classNames from 'classnames';
import LWTooltip from "../../common/LWTooltip";
import ForumIcon from "../../common/ForumIcon";

const SMALL_ICON_CLASSES = "relative top-0.5 mr-2 -ml-0.5 cursor-pointer text-grey-600 [--icon-size:13px]";

const CommentShortformIcon = ({comment, post, simple, iconClassName}: {
  comment: CommentsList,
  post: PostsMinimumInfo,
  simple?: boolean,
  iconClassName?: string,
}) => {
  // Top level shortform posts should show this icon/button, both to make shortform posts a bit more visually distinct, and to make it easier to grab permalinks for shortform posts.
  if (!comment.shortform || comment.topLevelCommentId) return null
  
  if (simple) return <div className="mt-1">
    <ForumIcon icon="Shortform" className={classNames(SMALL_ICON_CLASSES, iconClassName)} />
  </div>

  return (
    <LWTooltip title="Shortform">
      <Link to={commentGetPageUrlFromIds({postId:post._id, postSlug:post.slug, commentId: comment._id})}>
        <ForumIcon icon="Shortform" className={classNames(SMALL_ICON_CLASSES, iconClassName)} />
      </Link>
    </LWTooltip>
  )
}

export default CommentShortformIcon;


