import { shallowEqual, shallowEqualExcept } from "@/lib/utils/componentUtils";
import type { CommentTreeNode } from "@/lib/utils/unflatten";
import { COMMENT_DRAFT_TREE_OPTIONS, type CommentTreeOptions } from "../commentTree";
import type { ShownParentEvent, ShownParents } from "./commentPoolParents";

/** Which replies a pool loads: only the ones directly to a comment, or everything under it (if it's a top-level comment) */
export type LoadRepliesMode = "direct"|"all";

/** The parts of how a comment is displayed that the user can change. See `CommentDisplayNode` for what they amount to. */
export interface CommentDisplayState {
  /** Whether the comment's body and replies are hidden, with the toggle arrow closed */
  collapsed: boolean
  /**
   * Whether the comment is shortened to a single line:
   *  - "whileTruncated": as long as it's truncated, so if that's inherited,
   *    until the comment that it's a reply to is expanded
   *  - "whileTruncatedAndNotNew": likewise, except while it's highlighted as new
   *  - "untilExpanded": until this comment in particular is expanded
   */
  singleLine: "never"|"whileTruncated"|"whileTruncatedAndNotNew"|"untilExpanded"
  /**
   * Whether the comment's body is cut off:
   *  - "inherited": it is if the comment that it's a reply to is truncated
   *  - "repliesOnly": it isn't, but until it's expanded, replies inherit from
   *    it as though it was
   */
  truncation: "truncated"|"expanded"|"inherited"|"repliesOnly"
}

/** The state of each comment that has been in the pool, by comment ID */
export type CommentDisplayStates = ReadonlyMap<string, CommentDisplayState>;

/** Where a pool's top-level comments are, relative to comments that aren't in the pool */
export interface CommentPoolPosition {
  nestingLevel?: number
  isChild?: boolean
  parentCommentId?: string
  parentAnswerId?: string
}

export interface CommentDisplayNode {
  comment: CommentsList
  treeOptions: CommentTreeOptions
  nestingLevel: number
  isChild: boolean
  parentAnswerId: string|undefined
  /** Whether there are comments between this and the one it's nested under, which aren't being shown */
  isAfterGap: boolean
  isCollapsed: boolean
  isSingleLine: boolean
  isBodyTruncated: boolean
  /** Whether there's more of this comment, or of the thread under it, that expanding it would show */
  isExpandable: boolean
  isNew: boolean
  isHighlighted: boolean
  /** If the replies aren't in `children`, but should be loaded when they're needed, which ones to load */
  loadReplies: LoadRepliesMode|null
  /** Whether there's a button to show or hide the comment that this is a reply to, and which of those it does */
  parentToggle: "show"|"hide"|null
  /** If this was only added to the pool in order to show what a comment is a reply to, which kind of event that was */
  shownParentEvent: ShownParentEvent|null
  children: CommentDisplayNode[]
}

interface ResolveContext {
  states: CommentDisplayStates
  expandAll: boolean
  noSingleLineComments: boolean
  loadReplies: LoadRepliesMode|null
  shownParents: ShownParents
  hasGaps: boolean
  highlightedCommentId: string|null
}

interface NodePosition extends Pick<CommentDisplayNode, "treeOptions"|"nestingLevel"|"isChild"|"parentAnswerId"> {
  parentCommentId: string|undefined
  isParentTruncated: boolean
  /** Whether this would still be under another comment in the pool if parents weren't being shown */
  isReplyInPool: boolean
}

export function getDisplayState(states: CommentDisplayStates, commentId: string): CommentDisplayState {
  const state = states.get(commentId);
  if (!state) {
    throw new Error(`Comment ${commentId} doesn't have a state in this comment pool`);
  }
  return state;
}

function isSingleLine({ singleLine }: CommentDisplayState, { truncated, isNew }: { truncated: boolean, isNew: boolean }): boolean {
  switch (singleLine) {
    case "never": return false;
    case "whileTruncated": return truncated;
    case "whileTruncatedAndNotNew": return truncated && !isNew;
    case "untilExpanded": return true;
  }
}

function getParentToggle(comment: CommentsList, position: NodePosition, shownParents: ShownParents): CommentDisplayNode["parentToggle"] {
  if (!comment.parentCommentId || position.treeOptions.hideParentCommentToggle) {
    return null;
  }
  if (shownParents.childIds.has(comment._id)) {
    return "hide";
  }
  const isUnderParent = [position.parentCommentId, position.parentAnswerId].includes(comment.parentCommentId);
  return isUnderParent ? null : "show";
}

function isNewerThan(comment: CommentsList, date: Date|undefined): boolean {
  return !!date && new Date(comment.postedAt).getTime() > new Date(date).getTime();
}

function resolveNode(node: CommentTreeNode<CommentsList>, position: NodePosition, context: ResolveContext): CommentDisplayNode {
  const { item: comment, children } = node;
  const { treeOptions, isParentTruncated, isReplyInPool } = position;
  const { states, expandAll, noSingleLineComments, highlightedCommentId, shownParents } = context;

  const state = getDisplayState(states, comment._id);
  const isTruncated = state.truncation === "inherited" ? isParentTruncated : state.truncation !== "expanded";
  const truncated = isTruncated && !expandAll;
  const isNew = isNewerThan(comment, treeOptions.highlightDate);
  const singleLine = !noSingleLineComments && isSingleLine(state, { truncated, isNew });

  const isAfterGap = context.hasGaps && position.isChild && comment.parentCommentId !== position.parentCommentId;
  const nestingLevel = position.nestingLevel + (isAfterGap ? 1 : 0);
  const shownParentEvent = shownParents.parents.get(comment._id)?.event ?? null;
  // Showing the parent of a comment only moves the comment, so it still inherits what it did before
  const inherited = shownParentEvent
    ? { isParentTruncated, isReplyInPool }
    : { isParentTruncated: truncated, isReplyInPool: true };

  return {
    comment,
    treeOptions: shownParentEvent ? { ...treeOptions, initialShowEdit: false } : treeOptions,
    nestingLevel,
    isChild: position.isChild,
    parentAnswerId: position.parentAnswerId,
    isAfterGap,
    isCollapsed: state.collapsed,
    isSingleLine: singleLine,
    isBodyTruncated: truncated && state.truncation !== "repliesOnly",
    isExpandable: truncated || singleLine,
    isNew,
    isHighlighted: highlightedCommentId === comment._id,
    loadReplies: shownParentEvent ? null : context.loadReplies,
    parentToggle: getParentToggle(comment, position, shownParents),
    shownParentEvent,
    children: children.map(child => resolveNode(child, {
      treeOptions: (child.item.draft && inherited.isReplyInPool)
        ? { ...treeOptions, ...COMMENT_DRAFT_TREE_OPTIONS }
        : treeOptions,
      nestingLevel: nestingLevel + 1,
      isChild: true,
      parentCommentId: comment._id,
      parentAnswerId: position.parentAnswerId ?? (comment.answer ? comment._id : undefined),
      ...inherited,
    }, context)),
  };
}

export function resolveCommentDisplay({ tree, treeOptions, position, ...context }: {
  tree: Array<CommentTreeNode<CommentsList>>,
  treeOptions: CommentTreeOptions,
  position: CommentPoolPosition,
} & ResolveContext): CommentDisplayNode[] {
  return tree.map(node => resolveNode(node, {
    treeOptions,
    nestingLevel: position.nestingLevel ?? 1,
    isChild: !!position.isChild,
    parentCommentId: position.parentCommentId,
    parentAnswerId: position.parentAnswerId,
    isParentTruncated: false,
    isReplyInPool: false,
  }, context));
}

export function withDisplayState(states: CommentDisplayStates, commentId: string, changes: Partial<CommentDisplayState>): CommentDisplayStates {
  return new Map(states).set(commentId, { ...getDisplayState(states, commentId), ...changes });
}

/** Changes that show the whole body of a comment, if it isn't inside something that's collapsed */
export const expandedDisplayState = { singleLine: "never", truncation: "expanded" } satisfies Partial<CommentDisplayState>;

export function withCommentVisible(states: CommentDisplayStates, commentId: string, ancestorIds: string[]): CommentDisplayStates {
  const uncollapsed = [...ancestorIds, commentId].reduce(
    (newStates, id) => withDisplayState(newStates, id, { collapsed: false }),
    states,
  );
  return withDisplayState(uncollapsed, commentId, expandedDisplayState);
}

export function commentDisplayNodesEqual(a: CommentDisplayNode, b: CommentDisplayNode): boolean {
  if (a === b) return true;
  return shallowEqualExcept(a, b, ["treeOptions", "children"])
    && (a.treeOptions === b.treeOptions || shallowEqual(a.treeOptions, b.treeOptions))
    && a.children.length === b.children.length
    && a.children.every((child, i) => commentDisplayNodesEqual(child, b.children[i]));
}
