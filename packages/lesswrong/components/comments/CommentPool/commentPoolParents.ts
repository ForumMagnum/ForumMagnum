import type { CommentPoolEvent } from "./commentPoolInitialStates";
import type { ParentChoice } from "./commentPoolReducer";

export type ShownParentEvent = Extract<CommentPoolEvent, "openedParent"|"defaultParent">;

export interface ShownParent {
  comment: CommentsList
  event: ShownParentEvent
}

/** Comments that are only in a pool in order to show what other ones in it are replies to */
export interface ShownParents {
  parents: ReadonlyMap<string, ShownParent>
  /** The comments whose parents those are, including any whose parent is still loading */
  childIds: ReadonlySet<string>
}

export const noShownParents: ShownParents = { parents: new Map(), childIds: new Set() };

/** The IDs of the comments to load so that `getShownParents` can show them */
export function getParentIdsToLoad({ comments, parentChoices, showParentDefault }: {
  comments: CommentsList[],
  parentChoices: ReadonlyMap<string, ParentChoice>,
  showParentDefault: boolean,
}): string[] {
  const loadedIds = new Set(comments.map(comment => comment._id));
  const defaultParentIds = showParentDefault ? comments.map(comment => comment.parentCommentId) : [];
  // Ones that the user hid again are included, so that hiding one doesn't reload the others
  const chosenParentIds = [...parentChoices.values()].map(choice => choice.parentCommentId);
  return [...new Set([...defaultParentIds, ...chosenParentIds])].filter(id => id !== null).filter(id => !loadedIds.has(id));
}

/**
 * Work out which parents to show. A parent can have its own parent shown, and
 * so on, but only for as long as something under it still does.
 */
export function getShownParents({ comments, loadedParents, isLoading, parentChoices, showParentDefault }: {
  /** The comments that are in the pool anyway */
  comments: CommentsList[],
  loadedParents: ReadonlyMap<string, CommentsList>,
  isLoading: boolean,
  parentChoices: ReadonlyMap<string, ParentChoice>,
  showParentDefault: boolean,
}): ShownParents {
  const idsInPool = new Set(comments.map(comment => comment._id));
  const parents = new Map<string, ShownParent>();
  const childIds = new Set<string>();

  const addParentOf = (child: CommentsList, isShownByDefault: boolean) => {
    const parentId = child.parentCommentId;
    const choice = parentChoices.get(child._id);
    if (!parentId || idsInPool.has(parentId) || !(choice?.isShown ?? isShownByDefault)) {
      return;
    }
    const parent = loadedParents.get(parentId);
    if (parent || isLoading) {
      childIds.add(child._id);
    }
    if (parent) {
      const wasOpened = !!choice || parents.get(parentId)?.event === "openedParent";
      parents.set(parentId, { comment: parent, event: wasOpened ? "openedParent" : "defaultParent" });
      addParentOf(parent, false);
    }
  };

  for (const comment of comments) {
    addParentOf(comment, showParentDefault);
  }
  return { parents, childIds };
}
