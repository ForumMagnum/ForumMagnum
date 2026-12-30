import React from 'react';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import type { Hit } from 'react-instantsearch-core';
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import PostsTitle from "../posts/PostsTitle";
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";

const PostsListEditorSearchHit = ({hit}: {
  hit: Hit<AnyBecauseTodo>,
}) => {
  const post = hit as SearchPost;
  return (
    <PostsTooltip postId={post._id} postsList placement="left">
      <div className="border-b border-grey-200 p-2 hover:bg-grey-100">
        <div className="overflow-hidden text-ellipsis">
          <PostsTitle post={post as unknown as PostsListBase} isLink={false} />
        </div>
        <div>
          {post.authorDisplayName && <MetaInfo>
            {post.authorDisplayName}
          </MetaInfo>}
          <MetaInfo>
            {post.baseScore} karma
          </MetaInfo>
          {post.postedAt && <MetaInfo>
            <FormatDate date={post.postedAt} />
          </MetaInfo>}
          <Link to={postGetPageUrl(post)} className="float-right mr-2">
            (Link)
          </Link>
        </div>
      </div>
    </PostsTooltip>
  );
}

export default PostsListEditorSearchHit;


