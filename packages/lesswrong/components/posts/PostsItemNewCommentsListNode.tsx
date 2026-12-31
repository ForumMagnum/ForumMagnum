import React from 'react';
import sortBy from 'lodash/sortBy';
import { flattenCommentBranch, unflattenComments } from '../../lib/utils/unflatten';
import { CommentTreeOptions } from '../comments/commentTree';
import Loading from "../vulcan-core/Loading";
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";

const PostsItemNewCommentsListNode = ({commentsList, loadingState, title, reverseOrder, post, treeOptions}: {
  commentsList?: CommentsList[],
  loadingState: boolean,
  title?: string,
  reverseOrder?: boolean
  post: PostsList,
  treeOptions: CommentTreeOptions,
}) => {
  const orderedComments = (commentsList && reverseOrder)
    ? sortBy(unflattenComments(commentsList), thread => new Date(thread.item.postedAt)).flatMap(flattenCommentBranch)
    : commentsList;

  return (
    <div>
      {title && <div className="mb-1 text-[10px] text-grey-700 type-content-numerals">{title}</div>}
      {orderedComments && <CommentPool
        treeOptions={{
          ...treeOptions,
          post: post,
        }}
        getInitialStates={standardInitialStates({
          startTruncated: true,
          condensed: treeOptions.condensed,
          topLevelStartsOpen: post.shortform,
        })}
        comments={orderedComments}
        expandAllOnSearch
      />}
      {loadingState && <Loading className="ml-0 flex h-8 items-center pl-2"/>}
    </div>
  );
};

export default PostsItemNewCommentsListNode;


