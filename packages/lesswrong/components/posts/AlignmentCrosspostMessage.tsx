import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';

// This is deprecated, but we're keeping it around for now until we're sure we're not using it
const AlignmentCrosspostMessage = ({post}: {
  post: PostsBase,
}) => {
  const { isAF } = useForumType();

  if (post.af && !isAF) {
    return (
      <div className="type-content-notice type-post">
        Crossposted from the <a href={`https://alignmentforum.org/posts/${post._id}/${post.slug}`}>AI Alignment Forum</a>. May contain more technical jargon than usual.
      </div>
    );
  } else {
    return null
  }
}

export default AlignmentCrosspostMessage;


