import React from 'react';
import sortBy from 'lodash/sortBy';
import { flattenCommentBranch, unflattenComments } from '../../lib/utils/unflatten';
import { CommentTreeOptions } from '../comments/commentTree';
import Loading from "../vulcan-core/Loading";
import CommentPool from "../comments/CommentPool/CommentPool";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles('PostsItemNewCommentsListNode', (theme: ThemeType) => ({
  title: {
    fontSize: 10,
    ...theme.typography.commentStyle,
    color: theme.palette.text.dim700,
    marginBottom: 4
  },
  loading: {
    display: "flex",
    alignItems: "center",
    height: 32,
    marginLeft: 0,
    paddingLeft: 8,
  },
}))

const PostsItemNewCommentsListNode = ({commentsList, loadingState, title, reverseOrder, post, treeOptions}: {
  commentsList?: CommentsList[],
  loadingState: boolean,
  title?: string,
  reverseOrder?: boolean
  post: PostsList,
  treeOptions: CommentTreeOptions,
}) => {
  const classes = useStyles(styles);
  const lastCommentId = commentsList && commentsList[0]?._id
  const orderedComments = (commentsList && reverseOrder)
    ? sortBy(unflattenComments(commentsList), thread => new Date(thread.item.postedAt)).flatMap(flattenCommentBranch)
    : commentsList;

  return (
    <div>
      {title && <div className={classes.title}>{title}</div>}
      {orderedComments && <CommentPool
        treeOptions={{
          ...treeOptions,
          lastCommentId: lastCommentId,
          post: post,
        }}
        comments={orderedComments}
        startTruncated
        topLevelStartsOpen={post.shortform}
        expandAllOnSearch
      />}
      {loadingState && <Loading className={classes.loading}/>}
    </div>
  );
};

export default PostsItemNewCommentsListNode;


