import React, { useMemo, useReducer } from 'react';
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
import { resolveCommentDisplay, type CommentPoolPosition, type LoadRepliesMode } from './commentPoolDisplay';
import { withInitialStates, type GetInitialCommentStates } from './commentPoolInitialStates';
import { commentPoolReducer, initialCommentPoolState } from './commentPoolReducer';
import { buildCommentPoolTree, getCommentPoolEntries, getRepliesToMissingComments } from './commentPoolTree';
import { standardInitialStates } from './standardInitialStates';
import { useCommentsWithAncestors } from './useCommentsWithAncestors';
import { useShownParents } from './useShownParents';

const noComments: CommentsList[] = [];
const defaultInitialStates = standardInitialStates({});

export interface CommentPoolOptions extends CommentPoolPosition {
  /** The comments to display, in order. Threading is worked out by the pool. */
  comments: CommentsList[]|undefined
  treeOptions: CommentTreeOptions
  /** Usually `standardInitialStates(options)`. If this changes, that doesn't affect comments that are already in the pool. */
  getInitialStates?: GetInitialCommentStates
  /** Show the whole body of every comment. Unlike `getInitialStates`, this can be turned on later. */
  expandAll?: boolean
  loading?: boolean
  /** Whether `comments` was cut short by a limit. If so, the pool loads the comments that ones in it are replies to. */
  isPartialList?: boolean
  /** How many comments there are, including ones that aren't loaded, which `getInitialStates` can depend on */
  totalComments?: number
  /** For a pool with a single thread, its top comment. Comments whose parents aren't in the pool go directly under this, with the gap marked. */
  threadRootId?: string
  /** Load the replies to the comments in `comments`, once they aren't shown as a single line */
  loadReplies?: LoadRepliesMode
  /** Show what the comments are replies to, without the user having to ask */
  showParentDefault?: boolean
  expandAllOnSearch?: boolean
  /** Whether this is the page's main comments section (see `PrimaryCommentPoolContext`) */
  isPrimary?: boolean
}

/**
 * Owns the state of some threads of comments, such as which of them are
 * expanded or collapsed. The comments are displayed by a `CommentPoolThreads`
 * somewhere inside of this. `CommentPool` combines the two, for when there's
 * nothing else that needs to be inside.
 */
export const CommentPoolProvider = ({
  comments = noComments,
  treeOptions,
  getInitialStates = defaultInitialStates,
  expandAll = false,
  loading = false,
  isPartialList = false,
  totalComments = 0,
  threadRootId,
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
  const { displayStates, parentChoices, requestedCommentIds, revealTarget, focusedComment } = state;
  const isExpandingAll = expandAll || state.isExpandingAll;

  const contextCommentIds = useMemo(
    () => [...(isPartialList ? getRepliesToMissingComments(comments) : []), ...requestedCommentIds],
    [isPartialList, comments, requestedCommentIds]
  );
  const { comments: contextComments, loading: isLoadingContext } = useCommentsWithAncestors(contextCommentIds);

  const isAwaitingAncestors = isPartialList && isLoadingContext;
  const treeWithoutParents = useMemo(() => buildCommentPoolTree({
    comments,
    loadedComments: contextComments,
    threadRootId,
    parentCommentId,
    isAwaitingAncestors,
  }), [comments, contextComments, threadRootId, parentCommentId, isAwaitingAncestors]);
  const commentsWithoutParents = useMemo(
    () => getCommentPoolEntries(treeWithoutParents).map(({ comment }) => comment),
    [treeWithoutParents]
  );

  const shownParents = useShownParents({ comments: commentsWithoutParents, parentChoices, showParentDefault, dispatch });
  const commentTree = useMemo(() => shownParents.parents.size > 0
    ? buildCommentPoolTree({
      comments,
      loadedComments: [...contextComments, ...[...shownParents.parents.values()].map(({ comment }) => comment)],
      threadRootId,
      parentCommentId,
      isAwaitingAncestors,
    })
    : treeWithoutParents,
  [comments, contextComments, shownParents, treeWithoutParents, threadRootId, parentCommentId, isAwaitingAncestors]);

  // How a comment starts out doesn't depend on whether its parent had already been loaded
  const statesWithoutParents = withInitialStates(displayStates, {
    tree: treeWithoutParents,
    added: [
      { event: displayStates.size > 0 ? "loadedMore" : "initial", comments },
      { event: "loadedContext", comments: contextComments },
    ],
    totalComments,
    getInitialStates,
  });
  const states = withInitialStates(statesWithoutParents, {
    tree: commentTree,
    added: [...shownParents.parents.values()].map(({ comment, event }) => ({ event, comments: [comment] })),
    totalComments,
    getInitialStates,
  });
  if (states !== displayStates) {
    dispatch({ type: "addDisplayStates", displayStates: states });
  }

  const nodes = resolveCommentDisplay({
    tree: commentTree,
    treeOptions,
    position: { nestingLevel, isChild, parentCommentId, parentAnswerId },
    states,
    expandAll: isExpandingAll,
    noSingleLineComments,
    loadReplies: loadReplies ?? null,
    shownParents,
    hasGaps: !!threadRootId,
    highlightedCommentId: focusedComment?.commentId ?? null,
  });

  const isLoading = loading || isLoadingContext;
  const poolComments: CommentPoolComments = useMemo(() => {
    const entries = getCommentPoolEntries(commentTree);
    const entriesById = new Map(entries.map(entry => [entry.comment._id, entry]));
    return {
      comments: entries.map(({ comment }) => comment),
      commentTree,
      entriesById,
      isLoading,
      revealComment: (commentId) => dispatch({ type: "reveal", commentId, isInPool: entriesById.has(commentId) }),
    };
  }, [commentTree, isLoading]);

  const display: CommentPoolDisplay = {
    nodes,
    treeOptions,
    totalComments,
    hasTruncatedComments: [...states.values()].some(({ truncation }) => truncation === "truncated"),
    expandAllOnSearch: expandAllOnSearch || !!loadReplies,
    isExpandingAll,
    revealTarget,
    focusedComment,
    isLoadingList: loading,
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
