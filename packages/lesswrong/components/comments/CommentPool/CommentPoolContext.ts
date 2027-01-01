import { createContext, useContext, type Dispatch } from "react";
import { createContext as createSelectableContext, useContext as useSelectableContext } from "use-context-selector";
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
  /** Whether comments are being loaded, either by whatever gives the pool its list or by the pool itself */
  isLoading: boolean
  /** Scroll to a comment, after making it visible, and loading it if necessary */
  revealComment: (commentId: string) => void
}

export interface CommentPoolDisplay extends Pick<CommentPoolState, "isExpandingAll"|"revealTarget"|"focusedComment"> {
  nodes: CommentDisplayNode[]
  treeOptions: CommentTreeOptions
  totalComments: number
  /** This doesn't take `isExpandingAll` into account */
  hasTruncatedComments: boolean
  expandAllOnSearch: boolean
  isLoadingList: boolean
}

export const CommentPoolCommentsContext = createContext<CommentPoolComments|null>(null);
/**
 * This changes whenever a comment is expanded, collapsed, etc. When the value
 * of a normal context changes, React searches everything inside the provider
 * for components that use it, which is slow with hundreds of comments inside.
 * This kind of context notifies the components that use it instead.
 */
export const CommentPoolDisplayContext = createSelectableContext<CommentPoolDisplay|null>(null);
export const CommentPoolDispatchContext = createContext<Dispatch<CommentPoolAction>|null>(null);

/** The pool with the page's main comments section in it, for things elsewhere on the page that link to comments */
export const PrimaryCommentPoolContext = createContext<CommentPoolComments|null>(null);

function requireValue<T>(value: T|null): T {
  if (!value) {
    throw new Error("This has to be inside a CommentPoolProvider");
  }
  return value;
}

export const useCommentPoolComments = () => requireValue(useContext(CommentPoolCommentsContext));
export const useCommentPoolDisplay = () => requireValue(useSelectableContext(CommentPoolDisplayContext));
export const useCommentPoolDispatch = () => requireValue(useContext(CommentPoolDispatchContext));
/** Null if this isn't on a page with a main comments section */
export const usePrimaryCommentPool = () => useContext(PrimaryCommentPoolContext);
