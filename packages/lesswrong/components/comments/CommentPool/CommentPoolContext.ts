import { createContext, useContext, type Dispatch } from "react";
import type { CommentTreeNode } from "@/lib/utils/unflatten";
import type { CommentTreeOptions } from "../commentTree";
import type { CommentDisplayNode } from "./commentPoolDisplay";
import type { CommentPoolAction, CommentPoolState } from "./commentPoolReducer";
import type { CommentPoolEntry } from "./commentPoolTree";

/** The comments in a pool. Only changes when they do, not when they're expanded, collapsed, etc. */
export interface CommentPoolComments {
  comments: CommentsList[]
  commentTree: Array<CommentTreeNode<CommentsList>>
  entriesById: ReadonlyMap<string, CommentPoolEntry>
  /**
   * Scroll to a comment, after expanding it, uncollapsing whatever it's in, and
   * loading it if it isn't in the pool yet.
   */
  revealComment: (commentId: string) => void
}

/** How a pool's comments are displayed */
export interface CommentPoolDisplay extends Pick<CommentPoolState, "isExpandingAll"|"requestedCommentIds"|"revealTarget"|"focusedComment"> {
  nodes: CommentDisplayNode[]
  treeOptions: CommentTreeOptions
  totalComments: number
  expandAllOnSearch: boolean
  /** Whether the list of comments that the pool was given is still loading */
  isLoadingList: boolean
  /** Whether the pool is loading other comments that it was asked to show, or that the ones in the list are replies to */
  isLoadingMissingComments: boolean
  /** Whether the pool is loading the replies to its top-level comment for the first time */
  isLoadingReplies: boolean
}

export const CommentPoolCommentsContext = createContext<CommentPoolComments|null>(null);
export const CommentPoolDisplayContext = createContext<CommentPoolDisplay|null>(null);
export const CommentPoolDispatchContext = createContext<Dispatch<CommentPoolAction>|null>(null);

/**
 * The pool with the page's main comments section in it, for things elsewhere on
 * the page that link to comments in it.
 */
export const PrimaryCommentPoolContext = createContext<CommentPoolComments|null>(null);

function useRequiredContext<T>(context: React.Context<T|null>): T {
  const value = useContext(context);
  if (!value) {
    throw new Error("This has to be inside a CommentPoolProvider");
  }
  return value;
}

export const useCommentPoolComments = () => useRequiredContext(CommentPoolCommentsContext);
export const useCommentPoolDisplay = () => useRequiredContext(CommentPoolDisplayContext);
export const useCommentPoolDispatch = () => useRequiredContext(CommentPoolDispatchContext);
/** Null if this isn't on a page with a main comments section */
export const usePrimaryCommentPool = () => useContext(PrimaryCommentPoolContext);
