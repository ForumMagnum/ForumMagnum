import React from 'react';
import type { CommentTreeOptions } from '../comments/commentTree';
import PostsItemNewCommentsList from "./PostsItemNewCommentsList";
import PostsDialogItemNewCommentsList from "./PostsDialogItemNewCommentsList";

const isDialogPost = (post: PostsList): post is PostsList & { debate: true } => !!post.debate;

const PostsItemNewCommentsWrapper = ({terms, post, treeOptions}: {
  terms: CommentsViewTerms,
  post: PostsList,
  treeOptions: CommentTreeOptions,
}) => {
  if (isDialogPost(post)) {
    return <PostsDialogItemNewCommentsList
      terms={terms}
      post={post}
      treeOptions={treeOptions}
    />
  }

  return <PostsItemNewCommentsList
    terms={terms}
    post={post}
    treeOptions={treeOptions}
  />;
};

export default PostsItemNewCommentsWrapper;


