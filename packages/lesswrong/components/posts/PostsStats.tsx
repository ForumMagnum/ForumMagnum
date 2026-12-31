import React from 'react';
import MetaInfo from "../common/MetaInfo";

const PostsStats = ({post}: {
  post: PostsDetails,
}) => {
  return (
    <span className="opacity-50 max-md:hidden">
      {post.score &&
        <MetaInfo title="Score">
          {Math.floor(post.score*10000)/10000}
        </MetaInfo>
      }
      <MetaInfo title="Views">
        {post.viewCount || 0}
      </MetaInfo>
    </span>
  )
}

export default PostsStats


