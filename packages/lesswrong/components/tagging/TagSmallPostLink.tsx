import React from 'react';
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";
import SmallPostRow from "../posts/SmallPostRow";
import UsersName from "../users/UsersName";
import MetaInfo from "../common/MetaInfo";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("TagSmallPostLink", (theme: ThemeType) => ({
  author: {
    marginRight: 0,
    marginLeft: 20,
  },
}));

const TagSmallPostLink = ({post, hideMeta, wrap, widerSpacing}: {
  post: PostsList,
  hideMeta?: boolean,
  wrap?: boolean,
  widerSpacing?: boolean,
}) => {
  const classes = useStyles(styles);
  return <PostsTooltip post={post} clickable={false} placement="bottom-start">
    <SmallPostRow post={post} hideKarma={hideMeta} wrap={wrap} widerSpacing={widerSpacing}>
      {!hideMeta && post.user &&
        <MetaInfo className={classes.author}>
          <UsersName user={post.user} nowrap={!wrap} />
        </MetaInfo>
      }
    </SmallPostRow>
  </PostsTooltip>
}

export default TagSmallPostLink
