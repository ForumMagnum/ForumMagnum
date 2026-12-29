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

interface ParentLink {
  childId: string
  /** Undefined if it hasn't been loaded */
  parent: CommentsList|undefined
  event: ShownParentEvent
}

interface ParentLinkContext {
  idsInPool: ReadonlySet<string>
  loadedParents: ReadonlyMap<string, CommentsList>
  parentChoices: ReadonlyMap<string, ParentChoice>
}

/** The parent of a comment, the parent of that, and so on for as long as they should be shown */
function getParentLinks(child: CommentsList, isShownByDefault: boolean, context: ParentLinkContext): ParentLink[] {
  const parentId = child.parentCommentId;
  const choice = context.parentChoices.get(child._id);
  const isShown = choice?.isShown ?? isShownByDefault;
  if (!parentId || !isShown || context.idsInPool.has(parentId)) {
    return [];
  }
  const parent = context.loadedParents.get(parentId);
  return [
    { childId: child._id, parent, event: choice ? "openedParent" : "defaultParent" },
    ...(parent ? getParentLinks(parent, false, context) : []),
  ];
}

export function getShownParents({ comments, loadedParents, isLoading, parentChoices, showParentDefault }: {
  comments: CommentsList[],
  loadedParents: ReadonlyMap<string, CommentsList>,
  isLoading: boolean,
  parentChoices: ReadonlyMap<string, ParentChoice>,
  showParentDefault: boolean,
}): ShownParents {
  const context = { idsInPool: new Set(comments.map(comment => comment._id)), loadedParents, parentChoices };
  const links = comments.flatMap(comment => getParentLinks(comment, showParentDefault, context));
  // If a comment is the parent of several others, it counts as opened if it was for any of them
  const linksOpenedLast = [
    ...links.filter(({ event }) => event === "defaultParent"),
    ...links.filter(({ event }) => event === "openedParent"),
  ];
  return {
    parents: new Map(linksOpenedLast.flatMap(({ parent, event }): Array<[string, ShownParent]> =>
      parent ? [[parent._id, { comment: parent, event }]] : []
    )),
    childIds: new Set(links.filter(({ parent }) => parent || isLoading).map(({ childId }) => childId)),
  };
}
