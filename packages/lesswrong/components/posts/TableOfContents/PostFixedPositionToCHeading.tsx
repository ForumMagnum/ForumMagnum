import React from 'react';
import LWTooltip from "../../common/LWTooltip";

const PostFixedPositionToCHeading = ({post}: {
  post: PostsListWithVotes,
}) => {
  const wordCount = post.contentsExcerpt?.wordCount;

  const readTime = <div className="mb-3 ml-3 text-grey-alpha/50">{post.readTimeMinutes} min read</div>

  if (!wordCount) return readTime;

  return <LWTooltip title={`${Number(wordCount.toPrecision(2)).toLocaleString()} words`}>
    {readTime}
  </LWTooltip>
}

export default PostFixedPositionToCHeading;


