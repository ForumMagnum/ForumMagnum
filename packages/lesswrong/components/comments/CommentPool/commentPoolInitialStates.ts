import type { CommentTreeNode } from "@/lib/utils/unflatten";
import type { CommentDisplayState, CommentDisplayStates } from "./commentPoolDisplay";
import { getCommentPoolEntries } from "./commentPoolTree";

/**
 * Why there are comments in a pool that weren't there before:
 *  - "initial": they're the first ones that it was given
 *  - "loadedMore": the list that it was given changed, eg because more were
 *    loaded, they were sorted differently, or the user posted one
 *  - "loadedReplies": they're the replies that it loads (see `loadReplies`)
 *  - "loadedContext": it loaded them because something in the list is a reply
 *    to them, or because a link went to them
 *  - "openedParent": the user asked to see what a comment is a reply to
 *  - "defaultParent": they're what a comment is a reply to, in a pool that
 *    shows that without being asked (see `showParentDefault`)
 */
export type CommentPoolEvent = "initial"|"loadedMore"|"loadedReplies"|"loadedContext"|"openedParent"|"defaultParent";

/**
 * Decides how comments are displayed when they're added to a pool. This has to
 * return a state for each of `newCommentIds`, which are all in the tree. The
 * rest of the tree is comments that already have a state, or that are being
 * added at the same time because of a different event.
 */
export type GetInitialCommentStates = (args: {
  tree: Array<CommentTreeNode<CommentsList>>,
  event: CommentPoolEvent,
  newCommentIds: ReadonlySet<string>,
}) => CommentDisplayStates;

function getInitialState(initialStates: CommentDisplayStates, commentId: string): CommentDisplayState {
  const state = initialStates.get(commentId);
  if (!state) {
    throw new Error(`getInitialStates didn't return a state for comment ${commentId}`);
  }
  return state;
}

export interface AddedComments {
  event: CommentPoolEvent
  comments: CommentsList[]
}

/** Add states for the comments in the tree that don't have one yet, if there are any */
export function withInitialStates(states: CommentDisplayStates, { tree, added, getInitialStates }: {
  tree: Array<CommentTreeNode<CommentsList>>,
  /** Where the comments in the tree came from. If one is in here more than once, the first event is used. */
  added: AddedComments[],
  getInitialStates: GetInitialCommentStates,
}): CommentDisplayStates {
  const isNew = (comment: CommentsList) => !states.has(comment._id);
  if (!added.some(({ comments }) => comments.some(isNew))) {
    return states;
  }

  const idsInTree = new Set(getCommentPoolEntries(tree).map(({ comment }) => comment._id));

  return added.reduce((currentStates, { event, comments }) => {
    const newIds = comments.map(comment => comment._id).filter(id => idsInTree.has(id) && !currentStates.has(id));
    if (!newIds.length) {
      return currentStates;
    }
    const initialStates = getInitialStates({ tree, event, newCommentIds: new Set(newIds) });
    return new Map([
      ...currentStates,
      ...newIds.map((id): [string, CommentDisplayState] => [id, getInitialState(initialStates, id)]),
    ]);
  }, states);
}
