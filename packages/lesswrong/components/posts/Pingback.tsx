import React from 'react';
import { KARMA_WIDTH } from './LWPostsItem';
import PostsTooltip from "./PostsPreviewTooltip/PostsTooltip";
import PostsItem2MetaInfo from "./PostsItem2MetaInfo";
import KarmaDisplay from "../common/KarmaDisplay";
import PostsTitle, { undimReadTitleOnHoverClass } from "./PostsTitle";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import classNames from 'classnames';

const styles = defineStyles("Pingback", (theme: ThemeType) => ({
  root: {
    display: "flex",
    marginBottom: 2,
  },
  karma: {
    width: KARMA_WIDTH,
    marginRight: 8
  }
}));

const Pingback = ({post}: {
  post: PostsList,
}) => {
  const classes = useStyles(styles);

  return (
    <div className={classNames(undimReadTitleOnHoverClass, classes.root)}>
      <PostsItem2MetaInfo className={classes.karma}>
        <KarmaDisplay document={post} />
      </PostsItem2MetaInfo>
      <PostsTooltip post={post} placement="bottom-end" clickable>
        <PostsTitle post={post} read={!!post.lastVisitedAt} showIcons={false} wrap />
      </PostsTooltip>
    </div>
  );
}

export default Pingback;



