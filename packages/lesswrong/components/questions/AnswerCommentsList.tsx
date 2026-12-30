import React, { useMemo } from 'react';
import { flattenCommentBranch, type CommentTreeNode } from "../../lib/utils/unflatten";
import type { CommentTreeOptions } from '../comments/commentTree';
import { useCurrentTime } from '../../lib/utils/timeUtil';
import CommentPool from "../comments/CommentPool/CommentPool";
import { standardInitialStates } from "../comments/CommentPool/standardInitialStates";

const AnswerCommentsList = ({post, parentAnswer, commentTree, treeOptions}: {
  post: PostsList,
  commentTree: CommentTreeNode<CommentsList>[],
  treeOptions: CommentTreeOptions,
  parentAnswer: CommentsList,
}) => {
  const totalCount = parentAnswer.descendentCount;
  const now = useCurrentTime();
  const treeOptionsWithHighlight = useMemo(() => ({
    ...treeOptions,
    highlightDate: post?.lastVisitedAt ? new Date(post.lastVisitedAt) : now,
  }), [treeOptions, post?.lastVisitedAt, now]);
  
  const comments = useMemo(() => commentTree.flatMap(flattenCommentBranch), [commentTree]);
  
  return <div className="mt-2 -mr-3 mb-4 -ml-1">
    <CommentPool
      treeOptions={treeOptionsWithHighlight}
      totalComments={totalCount}
      comments={comments}
      parentCommentId={parentAnswer._id}
      parentAnswerId={parentAnswer._id}
      getInitialStates={standardInitialStates({ startTruncated: true, topLevelStartsOpen: true })}
      expandAllOnSearch
    />
  </div>
}

export default AnswerCommentsList;


