import React from 'react';
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import SmallPostRow from "../posts/SmallPostRow";
import UsersName from "../users/UsersName";
import MetaInfo from "../common/MetaInfo";

const TagSmallPostLink = ({post, hideMeta, wrap, widerSpacing}: {
  post: PostsList,
  hideMeta?: boolean,
  wrap?: boolean,
  widerSpacing?: boolean,
}) => {
  return <PostsTooltip post={post} clickable={false} placement="bottom-start">
    <SmallPostRow post={post} hideKarma={hideMeta} wrap={wrap} widerSpacing={widerSpacing}>
      {!hideMeta && post.user &&
        <MetaInfo className="mr-0! ml-5">
          <UsersName user={post.user} nowrap={!wrap} />
        </MetaInfo>
      }
    </SmallPostRow>
  </PostsTooltip>
}

export default TagSmallPostLink
