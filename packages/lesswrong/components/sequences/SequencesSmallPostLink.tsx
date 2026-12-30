import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import classNames from 'classnames';
import type { Placement as PopperPlacementType } from "popper.js"
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import PostReadCheckbox from "../posts/PostReadCheckbox";

const SequencesSmallPostLink = ({post, sequenceId, large, placement="left-start"}: {
  post: ChapterPostSlim,
  sequenceId: string,
  large?: boolean,
  placement?: PopperPlacementType,
}) => {
  return <div className={classNames(
    "relative flex grow items-center type-body2 type-post text-grey-900",
    large ? "my-2.5 text-[16.9px]" : "my-1.5",
  )}>
    <span className="relative top-px mr-2.5">
      <PostReadCheckbox post={post} />
    </span>
    <PostsTooltip
      postId={post._id}
      preload="on-screen"
      postsList={true}
      placement={placement}
      inlineBlock={false}
      clickable
    >
      <Link to={postGetPageUrl(post, sequenceId)}>
        {post.title}
      </Link>
    </PostsTooltip>
  </div>
}

export default SequencesSmallPostLink;


