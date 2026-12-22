import React from 'react';
import { QueryLink } from '../../../lib/reactRouterWrapper';
import FormatDate from "../../common/FormatDate";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('PostsRevisionMessage', (theme: ThemeType) => ({
  root: {
    ...theme.typography.contentNotice,
    ...theme.typography.postStyle
  },
}))

interface PostsRevisionMessageFragment {
  contentsExcerpt: { editedAt: string } | null
}

const PostsRevisionMessage = ({post}: {
  post: PostsRevisionMessageFragment|PostsList|SunshinePostsList,
}) => {
  const classes = useStyles(styles);

  if (!post.contentsExcerpt)
    return null;
  if (!("editedAt" in post.contentsExcerpt))
    return null;
  return (
    <div className={classes.root}>
      You are viewing a version of this post published on the <FormatDate date={post.contentsExcerpt.editedAt} format="Do MMM YYYY"/>.
      {" "}
      <QueryLink query={{revision: undefined}}>This link</QueryLink> will always display the most recent version of the post.
    </div>
  );
}

export default PostsRevisionMessage


