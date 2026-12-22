import { commentHasLlmReply } from "@/lib/llmReplies/helpers";
import { shallowEqual, shallowEqualExcept } from "@/lib/utils/componentUtils";
import type { CommentTreeNode } from "@/lib/utils/unflatten";
import { COMMENT_DRAFT_TREE_OPTIONS, type CommentTreeOptions } from "../commentTree";

const KARMA_COLLAPSE_THRESHOLD = -4;
const SINGLE_LINE_KARMA_THRESHOLD = 10;
const LOADED_REPLIES_NESTING_LEVEL = 2;

/**
 * The parts of how a comment is displayed that the user can change. What this
 * amounts to also depends on the comments that it's nested under, and on
 * options that apply to the whole pool (see `CommentDisplayNode`).
 */
export interface CommentDisplayState {
  /** Whether the comment's body and replies are hidden, with the toggle arrow closed */
  collapsed: boolean
  /**
   * Whether the comment is allowed to be shortened to one line. If it is, it
   * still only does so while it's truncated.
   */
  singleLine: boolean
  /** Whether the comment's body is cut off. If inherited, it is if the parent comment's is. */
  truncation: "truncated"|"expanded"|"inherited"
}

/** The state of each comment that has been in the pool, by comment ID */
export type CommentDisplayStates = ReadonlyMap<string, CommentDisplayState>;

/** Options that determine how a pool's comments start out, and the limits on how they can be displayed */
export interface CommentDisplayRules {
  /** Truncate comments, other than ones that have been expanded individually */
  startTruncated?: boolean
  /** Show all of the top-level comments' bodies, without that affecting the replies to them */
  forceUnTruncated?: boolean
  /** Don't collapse top-level comments for having low karma or being deleted */
  forceUnCollapsed?: boolean
  /** Don't start top-level comments as a single line, even if they're truncated */
  topLevelStartsOpen?: boolean
  /** Don't show comments that are newer than `treeOptions.highlightDate` as a single line (default true) */
  expandNewComments?: boolean
  /** Show all of every comment's body */
  expandAll?: boolean
  /** The user's setting to never show comments as a single line */
  noSingleLineComments?: boolean
}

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
  /** Collects the states of comments that didn't have one yet */
  initialStates: Map<string, CommentDisplayState>
  rules: CommentDisplayRules
  loadsReplies: boolean
  loadedRepliesTreeOptions: CommentTreeOptions
  hasGaps: boolean
  highlightedCommentId: string|null
}

interface NodePosition extends Pick<CommentDisplayNode, "treeOptions"|"nestingLevel"|"isChild"|"parentCommentId"|"parentAnswerId"> {
  isTopLevel: boolean
  /** Whether this is the start of a thread that decides for itself whether it's truncated */
  isThreadStart: boolean
  isThreadTruncated: boolean
}

function getInitialDisplayState(
  { item: comment, children }: CommentTreeNode<CommentsList>,
  { treeOptions, nestingLevel, isTopLevel, isThreadStart, isThreadTruncated }: NodePosition,
  { rules, loadsReplies }: ResolveContext,
): CommentDisplayState {
  const { condensed, postPage, forceSingleLine, forceNotSingleLine, lastCommentId, isSideComment } = treeOptions;
  const baseScore = comment.baseScore ?? 0;

  // A comment that summoned a model starts truncated whatever the thread size, even at the top level,
  // so it and everything beneath it start as one line unless they have 10+ karma.
  // Replies that get loaded after the comment is displayed don't have a say in how it starts.
  const isLlmQuery = !(isTopLevel && loadsReplies) && commentHasLlmReply(comment._id, children);
  const startsOpen = ((isTopLevel && rules.topLevelStartsOpen) || (nestingLevel === 1 && postPage)) && !isLlmQuery;
  const isMostRecent = lastCommentId === comment._id;

  const startsSingleLine = !rules.expandAll
    && (isThreadTruncated || isLlmQuery)
    && (baseScore < SINGLE_LINE_KARMA_THRESHOLD || !!condensed)
    && !(isMostRecent && condensed)
    && !startsOpen
    && !forceNotSingleLine;

  return {
    collapsed: !(isTopLevel && rules.forceUnCollapsed) && (comment.deleted || baseScore < KARMA_COLLAPSE_THRESHOLD),
    singleLine: !!forceSingleLine || (!!isSideComment && nestingLevel > 1) || startsSingleLine,
    truncation: ((isThreadStart && isThreadTruncated) || isLlmQuery) ? "truncated" : "inherited",
  };
}

function isTruncated({ truncation }: CommentDisplayState, isThreadTruncated: boolean, { expandAll }: CommentDisplayRules): boolean {
  if (expandAll) return false;
  return truncation === "inherited" ? isThreadTruncated : truncation === "truncated";
}

function isSingleLine(
  { singleLine }: CommentDisplayState,
  { forceSingleLine, forceNotSingleLine }: CommentTreeOptions,
  { noSingleLineComments, expandNewComments = true }: CommentDisplayRules,
  { truncated, isNew }: { truncated: boolean, isNew: boolean },
): boolean {
  if (!singleLine || noSingleLineComments) return false;
  if (forceSingleLine) return true;
  if (forceNotSingleLine) return false;
  return truncated && !(expandNewComments && isNew);
}

function isNewerThan(comment: CommentsList, date: Date|undefined): boolean {
  return !!date && new Date(comment.postedAt).getTime() > new Date(date).getTime();
}

function resolveNode(node: CommentTreeNode<CommentsList>, position: NodePosition, context: ResolveContext): CommentDisplayNode {
  const { item: comment, children } = node;
  const { treeOptions, isTopLevel, isThreadTruncated } = position;
  const { states, initialStates, rules, highlightedCommentId } = context;

  const existingState = states.get(comment._id);
  const state = existingState ?? getInitialDisplayState(node, position, context);
  if (!existingState) {
    initialStates.set(comment._id, state);
  }

  const truncated = isTruncated(state, isThreadTruncated, rules);
  const isNew = isNewerThan(comment, treeOptions.highlightDate);
  const singleLine = isSingleLine(state, treeOptions, rules, { truncated, isNew });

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
    isBodyTruncated: truncated && !(isTopLevel && rules.forceUnTruncated),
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
      isThreadStart: loadsReplies,
      isThreadTruncated: loadsReplies || truncated,
    }, context)),
  };
}

/**
 * Work out how to display every comment in a pool. Comments that don't have a
 * state yet are given one, based on the rest of the tree and on how the
 * comments above them are being displayed. The caller has to hold onto these
 * (`initialStates`) so that a comment doesn't change how it's displayed when,
 * for example, its karma does.
 */
export function resolveCommentDisplay({ tree, treeOptions, position, ...context }: {
  tree: Array<CommentTreeNode<CommentsList>>,
  treeOptions: CommentTreeOptions,
  position: CommentPoolPosition,
} & Omit<ResolveContext, "initialStates"|"loadedRepliesTreeOptions">): {
  nodes: CommentDisplayNode[],
  initialStates: CommentDisplayStates,
} {
  const initialStates = new Map<string, CommentDisplayState>();
  const loadedRepliesTreeOptions = { post: treeOptions.post, showCollapseButtons: true };

  const nodes = tree.map(node => resolveNode(node, {
    treeOptions,
    nestingLevel: position.nestingLevel ?? 1,
    isChild: !!position.isChild,
    parentCommentId: position.parentCommentId,
    parentAnswerId: position.parentAnswerId,
    isTopLevel: true,
    isThreadStart: true,
    isThreadTruncated: !!context.rules.startTruncated,
  }, { ...context, initialStates, loadedRepliesTreeOptions }));

  return { nodes, initialStates };
}

export function withDisplayState(states: CommentDisplayStates, commentId: string, changes: Partial<CommentDisplayState>): CommentDisplayStates {
  const state = states.get(commentId);
  if (!state) {
    throw new Error(`Comment ${commentId} isn't in this comment pool`);
  }
  return new Map(states).set(commentId, { ...state, ...changes });
}

/** Show the whole body of a comment, if it isn't inside something that's collapsed */
export function withCommentExpanded(states: CommentDisplayStates, commentId: string): CommentDisplayStates {
  return withDisplayState(states, commentId, { singleLine: false, truncation: "expanded" });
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
