import React from 'react';
import PostsTooltip from "./PostsPreviewTooltip/PostsTooltip";
import PostsItem2MetaInfo from "./PostsItem2MetaInfo";
import KarmaDisplay from "../common/KarmaDisplay";
import PostsTitle, { undimReadTitleOnHoverClass } from "./PostsTitle";
import classNames from 'classnames';

const Pingback = ({post}: {
  post: PostsList,
}) => {
  return (
    <div className={classNames("mb-0.5 flex", undimReadTitleOnHoverClass)}>
      <PostsItem2MetaInfo className="mr-2 w-8">
        <KarmaDisplay document={post} />
      </PostsItem2MetaInfo>
      <PostsTooltip post={post} placement="bottom-end" clickable>
        <PostsTitle post={post} read={!!post.lastVisitedAt} showIcons={false} wrap />
      </PostsTooltip>
    </div>
  );
}

export default Pingback;


