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
import { resolveCommentDisplay, type CommentPoolPosition } from './commentPoolDisplay';
import { withInitialStates, type GetInitialCommentStates } from './commentPoolInitialStates';
import { noShownParents } from './commentPoolParents';
import { commentPoolReducer, initialCommentPoolState } from './commentPoolReducer';
import { buildCommentPoolTree, getCommentPoolEntries, getMissingParentIds } from './commentPoolTree';
import { standardInitialStates } from './standardInitialStates';
import { useShownParents } from './useShownParents';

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
const defaultInitialStates = standardInitialStates({});

export interface CommentPoolOptions extends CommentPoolPosition {
  /** The comments to display, in order. Threading is worked out by the pool. */
  comments: CommentsList[]
  treeOptions: CommentTreeOptions
  /**
   * Decides which comments start out collapsed, truncated or as a single line,
   * both to begin with and when more are loaded. This is usually
   * `standardInitialStates(options)`. It's only used for comments that weren't
   * in the pool before, so if it changes, that doesn't affect the others.
   */
  getInitialStates?: GetInitialCommentStates
  /**
   * Show the whole body of every comment. For how they start out, use
   * `getInitialStates`; this is for expanding them all later on.
   */
  expandAll?: boolean
  /** Whether `comments` is still being loaded */
  loading?: boolean
  /**
   * Whether `comments` was cut short by a limit, so that there could be replies
   * in it to comments that aren't. If so, the pool loads those.
   */
  isPartialList?: boolean
  /** How many comments there are, including ones that aren't loaded. If there are enough, there's a notice that they're truncated. */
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
  /**
   * Show the comments that ones in `comments` are replies to, without the user
   * having to ask for them.
   */
  showParentDefault?: boolean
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
  getInitialStates = defaultInitialStates,
  expandAll = false,
  loading = false,
  isPartialList = false,
  totalComments = 0,
  threadRootId,
  hasGaps = false,
  loadReplies,
  showParentDefault = false,
  expandAllOnSearch = false,
  isPrimary = false,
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
  const { displayStates, parentChoices, isExpandingAll, requestedCommentIds, revealTarget, focusedComment } = state;

  if (loadReplies && comments.length !== 1) {
    throw new Error("A comment pool can only load the replies to one comment");
  }

  const rootId = loadReplies ? comments[0]._id : threadRootId;
  const listEvent = displayStates.size > 0 ? "loadedMore" : "initial";

  const displayOptions = {
    treeOptions,
    position: { nestingLevel, isChild, parentCommentId, parentAnswerId },
    expandAll: expandAll || isExpandingAll,
    noSingleLineComments,
    loadsRepliesTo: loadReplies ? comments[0]._id : null,
    hasGaps,
    highlightedCommentId: focusedComment?.commentId ?? null,
  };

  // If the pool loads replies, then how the comment above them is displayed determines whether to
  // load them, so it needs a state before they're in the tree.
  const rootTree = loadReplies ? unflattenComments(comments) : [];
  const rootStates = loadReplies
    ? withInitialStates(displayStates, { tree: rootTree, added: [{ event: listEvent, comments }], getInitialStates })
    : displayStates;
  const needsReplies = resolveCommentDisplay({ ...displayOptions, tree: rootTree, states: rootStates, shownParents: noShownParents }).some(root => !root.isSingleLine);
  const { data: repliesData, loading: repliesLoading } = useQuery(RepliesQuery, {
    variables: {
      selector: getRepliesSelector(comments[0]?._id, loadReplies),
      limit: MAX_LOADED_REPLIES,
      enableTotal: false,
    },
    skip: !needsReplies,
  });
  const replies = repliesData?.comments?.results ?? noComments;

  const missingCommentIds = useMemo(
    () => [...(isPartialList ? getMissingParentIds(comments) : []), ...requestedCommentIds],
    [isPartialList, comments, requestedCommentIds]
  );
  const { data: missingCommentsData, previousData: previousMissingCommentsData, loading: isLoadingMissingComments } = useQuery(CommentsWithAncestorsQuery, {
    variables: { commentIds: missingCommentIds },
    skip: !missingCommentIds.length,
  });
  const missingComments = (missingCommentsData ?? previousMissingCommentsData)?.CommentsWithAncestors ?? noComments;

  const isAwaitingAncestors = isPartialList && isLoadingMissingComments;
  const treeWithoutParents = useMemo(() => buildCommentPoolTree({
    comments,
    loadedComments: [...replies, ...missingComments],
    threadRootId: rootId,
    isAwaitingAncestors,
  }), [comments, replies, missingComments, rootId, isAwaitingAncestors]);
  const commentsWithoutParents = useMemo(
    () => getCommentPoolEntries(treeWithoutParents).map(({ comment }) => comment),
    [treeWithoutParents]
  );

  const shownParents = useShownParents({ comments: commentsWithoutParents, parentChoices, showParentDefault, dispatch });
  const commentTree = useMemo(() => shownParents.parents.size > 0
    ? buildCommentPoolTree({
      comments,
      loadedComments: [...replies, ...missingComments, ...[...shownParents.parents.values()].map(({ comment }) => comment)],
      threadRootId: rootId,
      isAwaitingAncestors,
    })
    : treeWithoutParents,
  [comments, replies, missingComments, shownParents, treeWithoutParents, rootId, isAwaitingAncestors]);

  // How a comment starts out doesn't depend on whether its parent had already been loaded
  const statesWithoutParents = withInitialStates(rootStates, {
    tree: treeWithoutParents,
    added: [
      { event: listEvent, comments },
      { event: "loadedReplies", comments: replies },
      { event: "loadedContext", comments: missingComments },
    ],
    getInitialStates,
  });
  const states = withInitialStates(statesWithoutParents, {
    tree: commentTree,
    added: [...shownParents.parents.values()].map(({ comment, event }) => ({ event, comments: [comment] })),
    getInitialStates,
  });
  if (states !== displayStates) {
    dispatch({ type: "addDisplayStates", displayStates: states });
  }
  const nodes = resolveCommentDisplay({ ...displayOptions, tree: commentTree, states, shownParents });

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
    isLoadingReplies: repliesLoading && !repliesData,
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
