import React from 'react';
import { useQuery } from '@/lib/crud/useQuery';
import Loading from '@/components/vulcan-core/Loading';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import type { CommentTreeOptions } from '../commentTree';
import { CommentPoolRepliesQuery } from '../queries';
import CommentPool from './CommentPool';
import { useCommentPoolDisplay } from './CommentPoolContext';
import type { LoadRepliesMode } from './commentPoolDisplay';
import { standardInitialStates } from './standardInitialStates';

const styles = defineStyles('LoadedReplies', () => ({
  loading: {
    // The dots extend below the spinner's own height
    paddingBottom: 16,
  },
}));

const MAX_LOADED_REPLIES = 500;
const MIN_NESTING_LEVEL = 2;

const repliesInitialStates = standardInitialStates({ startTruncated: true });

function getRepliesSelector(commentId: string, mode: LoadRepliesMode) {
  return mode === "direct"
    ? { commentReplies: { parentCommentId: commentId } }
    : { repliesToCommentThread: { topLevelCommentId: commentId } };
}

/** The replies to a comment in a pool that has `loadReplies`. They're in a pool of their own, inside that one. */
const LoadedReplies = ({ comment, mode, post, nestingLevel, parentAnswerId }: {
  comment: CommentsList,
  mode: LoadRepliesMode,
  post: CommentTreeOptions["post"],
  nestingLevel: number,
  parentAnswerId?: string,
}) => {
  const classes = useStyles(styles);
  const { isExpandingAll } = useCommentPoolDisplay();
  const { data, loading } = useQuery(CommentPoolRepliesQuery, {
    variables: {
      selector: getRepliesSelector(comment._id, mode),
      limit: MAX_LOADED_REPLIES,
      enableTotal: false,
    },
  });
  const replies = data?.comments?.results;

  if (!replies) {
    const showLoading = loading && comment.descendentCount > 0;
    return showLoading ? <div className={classes.loading}><Loading/></div> : null;
  }
  return <CommentPool
    comments={replies}
    treeOptions={{ post, showCollapseButtons: true }}
    getInitialStates={repliesInitialStates}
    expandAll={isExpandingAll}
    nestingLevel={Math.max(MIN_NESTING_LEVEL, nestingLevel)}
    isChild
    parentCommentId={comment._id}
    parentAnswerId={parentAnswerId}
  />
}

export default LoadedReplies;
