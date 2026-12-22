import React, { useCallback, useMemo, useReducer } from 'react';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { unflattenComments } from '@/lib/utils/unflatten';
import { useFilteredCurrentUser } from '@/components/common/withUser';
import type { CommentTreeOptions } from '../commentTree';
import {
  CommentPoolCommentsContext,
  CommentPoolDispatchContext,
  CommentPoolDisplayContext,
  PrimaryCommentPoolContext,
  type CommentPoolComments,
  type CommentPoolDisplay,
} from './CommentPoolContext';
import { resolveCommentDisplay, type CommentDisplayRules, type CommentPoolPosition } from './commentPoolDisplay';
import { commentPoolReducer, initialCommentPoolState } from './commentPoolReducer';
import { buildCommentPoolTree, getCommentPoolEntries, getMissingParentIds } from './commentPoolTree';

/** Posts with at least this many comments start with replies truncated */
export const POST_COMMENT_COUNT_TRUNCATE_THRESHOLD = 70;

const MAX_LOADED_REPLIES = 500;

const CommentsWithAncestorsQuery = gql(`
  query CommentPoolCommentsWithAncestors($commentIds: [String!]!) {
    CommentsWithAncestors(commentIds: $commentIds) {
      ...CommentsList
    }
  }
`);

const RepliesQuery = gql(`
  query CommentPoolReplies($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...CommentsList
      }
    }
  }
`);

const noComments: CommentsList[] = [];

export interface CommentPoolOptions extends Omit<CommentDisplayRules, "noSingleLineComments">, CommentPoolPosition {
  /** The comments to display, in order. Threading is worked out by the pool. */
  comments: CommentsList[]
  treeOptions: CommentTreeOptions
  /** Whether `comments` is still being loaded */
  loading?: boolean
  /**
   * Whether `comments` was cut short by a limit, so that there could be replies
   * in it to comments that aren't. If so, the pool loads those.
   */
  isPartialList?: boolean
  /** How many comments there are, including ones that aren't loaded. If there are enough, they start truncated. */
  totalComments?: number
  /**
   * For a pool with a single thread, the ID of the comment that everything else
   * in it is under. If a comment's parent isn't in the pool, then it's put
   * directly under this one.
   */
  threadRootId?: string
  /** Mark the places where comments are missing from between a comment and the root of the thread that it's under */
  hasGaps?: boolean
  /**
   * For a pool with one comment, load the replies to it, as long as it isn't
   * shown as a single line: either only the replies directly to it, or
   * everything under it (which only works if it's a top-level comment).
   */
  loadReplies?: "direct"|"all"
  /** Expand all of the comments when the user presses the browser's hotkey for searching in the page */
  expandAllOnSearch?: boolean
  /** Whether this is the page's main comments section, which links to a comment on the page should go to */
  isPrimary?: boolean
}

function getRepliesSelector(commentId: string, loadReplies: CommentPoolOptions["loadReplies"]) {
  return loadReplies === "direct"
    ? { commentReplies: { parentCommentId: commentId } }
    : { repliesToCommentThread: { topLevelCommentId: commentId } };
}

/**
 * Owns the state of some threads of comments: which comments there are, and
 * which of them are expanded, collapsed, and so on. This is above the threads
 * rather than distributed among the comments, so that how one comment is
 * displayed can depend on the others, and so that other parts of the page can
 * go to a comment that isn't currently visible.
 *
 * The comments are displayed by a `CommentPoolThreads` somewhere inside of
 * this. `CommentPool` combines the two, for when there's nothing else that
 * needs to be inside.
 */
export const CommentPoolProvider = ({
  comments,
  treeOptions,
  loading = false,
  isPartialList = false,
  totalComments = 0,
  threadRootId,
  hasGaps = false,
  loadReplies,
  expandAllOnSearch = false,
  isPrimary = false,
  startTruncated,
  forceUnTruncated,
  forceUnCollapsed,
  topLevelStartsOpen,
  expandNewComments,
  expandAll,
  nestingLevel,
  isChild,
  parentCommentId,
  parentAnswerId,
  children,
}: CommentPoolOptions & {
  children: React.ReactNode
}) => {
  const noSingleLineComments = useFilteredCurrentUser(u => !!u?.noSingleLineComments);
  const [state, dispatch] = useReducer(commentPoolReducer, initialCommentPoolState);
  const { displayStates, isExpandingAll, requestedCommentIds, revealTarget, focusedComment } = state;

  if (loadReplies && comments.length !== 1) {
    throw new Error("A comment pool can only load the replies to one comment");
  }

  const displayOptions = {
    treeOptions,
    position: { nestingLevel, isChild, parentCommentId, parentAnswerId },
    states: displayStates,
    rules: {
      startTruncated: startTruncated || totalComments >= POST_COMMENT_COUNT_TRUNCATE_THRESHOLD,
      forceUnTruncated,
      forceUnCollapsed,
      topLevelStartsOpen,
      expandNewComments,
      expandAll: expandAll || isExpandingAll,
      noSingleLineComments,
    },
    loadsReplies: !!loadReplies,
    hasGaps,
    highlightedCommentId: focusedComment?.commentId ?? null,
  };

  const needsReplies = !!loadReplies && !resolveCommentDisplay({ ...displayOptions, tree: unflattenComments(comments) }).nodes[0].isSingleLine;
  const { data: repliesData, loading: repliesLoading } = useQuery(RepliesQuery, {
    variables: {
      selector: getRepliesSelector(comments[0]?._id, loadReplies),
      limit: MAX_LOADED_REPLIES,
      enableTotal: false,
    },
    skip: !needsReplies,
  });
  const replies = repliesData?.comments?.results;

  const missingCommentIds = useMemo(
    () => [...(isPartialList ? getMissingParentIds(comments) : []), ...requestedCommentIds],
    [isPartialList, comments, requestedCommentIds]
  );
  const { data: missingCommentsData, previousData: previousMissingCommentsData, loading: isLoadingMissingComments } = useQuery(CommentsWithAncestorsQuery, {
    variables: { commentIds: missingCommentIds },
    skip: !missingCommentIds.length,
  });
  const missingComments = (missingCommentsData ?? previousMissingCommentsData)?.CommentsWithAncestors;

  const rootId = loadReplies ? comments[0]._id : threadRootId;
  const isAwaitingAncestors = isPartialList && isLoadingMissingComments;
  const commentTree = useMemo(() => buildCommentPoolTree({
    comments,
    loadedComments: [...(replies ?? noComments), ...(missingComments ?? noComments)],
    threadRootId: rootId,
    isAwaitingAncestors,
  }), [comments, replies, missingComments, rootId, isAwaitingAncestors]);

  const { nodes, initialStates } = resolveCommentDisplay({ ...displayOptions, tree: commentTree });
  if (initialStates.size > 0) {
    dispatch({ type: "addDisplayStates", displayStates: initialStates });
  }

  const revealComment = useCallback((commentId: string) => dispatch({ type: "reveal", commentId }), []);
  const poolComments: CommentPoolComments = useMemo(() => {
    const entries = getCommentPoolEntries(commentTree);
    return {
      comments: entries.map(({ comment }) => comment),
      commentTree,
      entriesById: new Map(entries.map(entry => [entry.comment._id, entry])),
      revealComment,
    };
  }, [commentTree, revealComment]);

  const display: CommentPoolDisplay = {
    nodes,
    treeOptions,
    totalComments,
    expandAllOnSearch: expandAllOnSearch || !!loadReplies,
    isExpandingAll,
    requestedCommentIds,
    revealTarget,
    focusedComment,
    isLoadingList: loading,
    isLoadingMissingComments,
    isLoadingReplies: repliesLoading && !replies,
  };

  const pool = <CommentPoolDispatchContext.Provider value={dispatch}>
    <CommentPoolCommentsContext.Provider value={poolComments}>
      <CommentPoolDisplayContext.Provider value={display}>
        {children}
      </CommentPoolDisplayContext.Provider>
    </CommentPoolCommentsContext.Provider>
  </CommentPoolDispatchContext.Provider>;

  return isPrimary
    ? <PrimaryCommentPoolContext.Provider value={poolComments}>{pool}</PrimaryCommentPoolContext.Provider>
    : pool;
}
