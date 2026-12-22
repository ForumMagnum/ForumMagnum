import { shallowEqual, shallowEqualExcept } from "@/lib/utils/componentUtils";
import type { CommentTreeNode } from "@/lib/utils/unflatten";
import { COMMENT_DRAFT_TREE_OPTIONS, type CommentTreeOptions } from "../commentTree";

const LOADED_REPLIES_NESTING_LEVEL = 2;

/**
 * The parts of how a comment is displayed that the user can change. What this
 * amounts to also depends on the comments that it's nested under, and on what
 * applies to the whole pool, eg whether the user expanded all of it (see
 * `CommentDisplayNode`).
 */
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

/** A comment and the replies to it, with everything about how they're displayed worked out */
export interface CommentDisplayNode {
  comment: CommentsList
  treeOptions: CommentTreeOptions
  nestingLevel: number
  isChild: boolean
  parentCommentId: string|undefined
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
  /** Whether the replies are ones that the pool loads when they're needed */
  loadsReplies: boolean
  children: CommentDisplayNode[]
}

interface ResolveContext {
  states: CommentDisplayStates
  /** Show the whole body of every comment, other than ones that are a single line until they're expanded */
  expandAll: boolean
  /** The user's setting to never show comments as a single line */
  noSingleLineComments: boolean
  loadsReplies: boolean
  loadedRepliesTreeOptions: CommentTreeOptions
  hasGaps: boolean
  highlightedCommentId: string|null
}

interface NodePosition extends Pick<CommentDisplayNode, "treeOptions"|"nestingLevel"|"isChild"|"parentCommentId"|"parentAnswerId"> {
  isTopLevel: boolean
  isParentTruncated: boolean
}

function getDisplayState(states: CommentDisplayStates, commentId: string): CommentDisplayState {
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

function isNewerThan(comment: CommentsList, date: Date|undefined): boolean {
  return !!date && new Date(comment.postedAt).getTime() > new Date(date).getTime();
}

function resolveNode(node: CommentTreeNode<CommentsList>, position: NodePosition, context: ResolveContext): CommentDisplayNode {
  const { item: comment, children } = node;
  const { treeOptions, isTopLevel, isParentTruncated } = position;
  const { states, expandAll, noSingleLineComments, highlightedCommentId } = context;

  const state = getDisplayState(states, comment._id);
  const isTruncated = state.truncation === "inherited" ? isParentTruncated : state.truncation !== "expanded";
  const truncated = isTruncated && !expandAll;
  const isNew = isNewerThan(comment, treeOptions.highlightDate);
  const singleLine = !noSingleLineComments && isSingleLine(state, { truncated, isNew });

  const isAfterGap = context.hasGaps && position.isChild && comment.parentCommentId !== position.parentCommentId;
  const nestingLevel = position.nestingLevel + (isAfterGap ? 1 : 0);
  const loadsReplies = isTopLevel && context.loadsReplies;
  const childTreeOptions = loadsReplies ? context.loadedRepliesTreeOptions : treeOptions;

  return {
    comment,
    treeOptions,
    nestingLevel,
    isChild: position.isChild,
    parentCommentId: position.parentCommentId,
    parentAnswerId: position.parentAnswerId,
    isAfterGap,
    isCollapsed: state.collapsed,
    isSingleLine: singleLine,
    isBodyTruncated: truncated && state.truncation !== "repliesOnly",
    isExpandable: truncated || singleLine,
    isNew,
    isHighlighted: highlightedCommentId === comment._id,
    loadsReplies,
    children: children.map(child => resolveNode(child, {
      treeOptions: (child.item.draft && !loadsReplies)
        ? { ...childTreeOptions, ...COMMENT_DRAFT_TREE_OPTIONS }
        : childTreeOptions,
      nestingLevel: loadsReplies ? LOADED_REPLIES_NESTING_LEVEL : nestingLevel + 1,
      isChild: true,
      parentCommentId: comment._id,
      parentAnswerId: position.parentAnswerId ?? (comment.answer ? comment._id : undefined),
      isTopLevel: false,
      isParentTruncated: truncated,
    }, context)),
  };
}

/** Work out how to display every comment in a pool, all of which have to have a state */
export function resolveCommentDisplay({ tree, treeOptions, position, ...context }: {
  tree: Array<CommentTreeNode<CommentsList>>,
  treeOptions: CommentTreeOptions,
  position: CommentPoolPosition,
} & Omit<ResolveContext, "loadedRepliesTreeOptions">): CommentDisplayNode[] {
  const loadedRepliesTreeOptions = { post: treeOptions.post, showCollapseButtons: true };

  return tree.map(node => resolveNode(node, {
    treeOptions,
    nestingLevel: position.nestingLevel ?? 1,
    isChild: !!position.isChild,
    parentCommentId: position.parentCommentId,
    parentAnswerId: position.parentAnswerId,
    isTopLevel: true,
    isParentTruncated: false,
  }, { ...context, loadedRepliesTreeOptions }));
}

export function withDisplayState(states: CommentDisplayStates, commentId: string, changes: Partial<CommentDisplayState>): CommentDisplayStates {
  return new Map(states).set(commentId, { ...getDisplayState(states, commentId), ...changes });
}

/** Show the whole body of a comment, if it isn't inside something that's collapsed */
export function withCommentExpanded(states: CommentDisplayStates, commentId: string): CommentDisplayStates {
  return withDisplayState(states, commentId, { singleLine: "never", truncation: "expanded" });
}

/** Show the whole body of a comment, wherever in the tree it is */
export function withCommentVisible(states: CommentDisplayStates, commentId: string, ancestorIds: string[]): CommentDisplayStates {
  const uncollapsed = [...ancestorIds, commentId].reduce(
    (newStates, id) => withDisplayState(newStates, id, { collapsed: false }),
    states,
  );
  return withCommentExpanded(uncollapsed, commentId);
}

export function commentDisplayNodesEqual(a: CommentDisplayNode, b: CommentDisplayNode): boolean {
  if (a === b) return true;
  return shallowEqualExcept(a, b, ["treeOptions", "children"])
    && (a.treeOptions === b.treeOptions || shallowEqual(a.treeOptions, b.treeOptions))
    && a.children.length === b.children.length
    && a.children.every((child, i) => commentDisplayNodesEqual(child, b.children[i]));
}
