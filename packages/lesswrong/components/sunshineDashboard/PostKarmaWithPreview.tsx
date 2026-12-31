import React from 'react';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import classNames from 'classnames';
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import FormatDate from "../common/FormatDate";

const SCORE_TITLE_FORMAT_CLASSES = "mr-2 inline-block w-[30px] text-center";

const PostKarmaWithPreview = ({post, displayTitle, reviewedAt}: {
  post: SunshinePostsList,
  displayTitle: boolean,
  reviewedAt?: Date
}) => {
  const isNew = !reviewedAt || new Date(post.postedAt) > reviewedAt;

  return (
    <PostsTooltip
      post={post}
      placement={displayTitle ? "right-start" : "bottom-start"}
      clickable
    >
      <span className={classNames("mr-2 whitespace-nowrap", displayTitle && "block")}>
        <Link
          className={classNames(
            isNew ? "text-primary-main" : !post.draft && "text-grey-900",
            post.draft ? "font-normal opacity-60" : isNew && "font-semibold",
          )}
          to={postGetPageUrl(post)}
        >
          {displayTitle && <span className={SCORE_TITLE_FORMAT_CLASSES}>
            <FormatDate date={post.postedAt} />
          </span>}
          <span className={classNames(displayTitle && SCORE_TITLE_FORMAT_CLASSES)}>
            {post.baseScore}
          </span>
          {displayTitle && post.title}
        </Link>
      </span>
    </PostsTooltip>
  );
}

export default PostKarmaWithPreview


