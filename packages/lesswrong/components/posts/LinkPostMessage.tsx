import { postGetLink } from '../../lib/collections/posts/helpers';
import React from 'react';
import classNames from 'classnames';
import HoverPreviewLink from '../linkPreview/HoverPreviewLink';

const LinkPostMessage = ({post, negativeTopMargin}: {
  post: PostsBase,
  negativeTopMargin?: boolean
}) => {
  if (!post.url)
    return null;

  return (
    <div className={classNames("type-content-notice type-post", negativeTopMargin && "-mt-3.5")}>
      This is a linkpost for <HoverPreviewLink
        href={postGetLink(post)}
        className="text-primary-main"
      >{post.url}</HoverPreviewLink>
    </div>
  );
}

export default LinkPostMessage;


