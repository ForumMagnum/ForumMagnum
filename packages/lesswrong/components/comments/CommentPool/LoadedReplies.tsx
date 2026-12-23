import React from 'react';
import { useQuery } from '@/lib/crud/useQuery';
import Loading from '@/components/vulcan-core/Loading';
import type { CommentTreeOptions } from '../commentTree';
import { CommentPoolRepliesQuery } from '../queries';
import CommentPool from './CommentPool';
import { useCommentPoolDisplay } from './CommentPoolContext';
import type { LoadRepliesMode } from './commentPoolDisplay';
import { standardInitialStates } from './standardInitialStates';

const MAX_LOADED_REPLIES = 500;
const MIN_NESTING_LEVEL = 2;

const repliesInitialStates = standardInitialStates({ startTruncated: true });

function getRepliesSelector(commentId: string, mode: LoadRepliesMode) {
  return mode === "direct"
    ? { commentReplies: { parentCommentId: commentId } }
    : { repliesToCommentThread: { topLevelCommentId: commentId } };
}

/** The replies to a comment in a pool that has `loadReplies`. They're in a pool of their own, inside that one. */
const LoadedReplies = ({ commentId, mode, post, nestingLevel, parentAnswerId }: {
  commentId: string,
  mode: LoadRepliesMode,
  post: CommentTreeOptions["post"],
  nestingLevel: number,
  parentAnswerId?: string,
}) => {
  const { isExpandingAll } = useCommentPoolDisplay();
  const { data, loading } = useQuery(CommentPoolRepliesQuery, {
    variables: {
      selector: getRepliesSelector(commentId, mode),
      limit: MAX_LOADED_REPLIES,
      enableTotal: false,
    },
  });
  const replies = data?.comments?.results;

  if (!replies) {
    return loading ? <Loading/> : null;
  }
  return <CommentPool
    comments={replies}
    treeOptions={{ post, showCollapseButtons: true }}
    getInitialStates={repliesInitialStates}
    expandAll={isExpandingAll}
    nestingLevel={Math.max(MIN_NESTING_LEVEL, nestingLevel)}
    isChild
    parentCommentId={commentId}
    parentAnswerId={parentAnswerId}
  />
}

export default LoadedReplies;
