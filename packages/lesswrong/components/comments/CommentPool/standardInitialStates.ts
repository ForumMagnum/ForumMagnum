import { commentHasLlmReply } from "@/lib/llmReplies/helpers";
import type { CommentTreeNode } from "@/lib/utils/unflatten";
import type { CommentDisplayState } from "./commentPoolDisplay";
import type { GetInitialCommentStates } from "./commentPoolInitialStates";

const KARMA_COLLAPSE_THRESHOLD = -4;
const SINGLE_LINE_KARMA_THRESHOLD = 10;

/** Posts with at least this many comments start with replies truncated */
export const POST_COMMENT_COUNT_TRUNCATE_THRESHOLD = 70;

export interface StandardInitialStatesOptions {
  /** Truncate comments, and shorten the ones with low karma to a single line */
  startTruncated?: boolean
  /** How many comments there are, including ones that aren't loaded. If there are enough, they start truncated. */
  totalComments?: number
  /** Shorten truncated comments to a single line whatever their karma, except for `lastCommentId` */
  condensed?: boolean
  /** The most recent comment, for `condensed` */
  lastCommentId?: string
  /** Shorten every truncated reply to a single line, including `lastCommentId` */
  repliesStartSingleLine?: boolean
  /** Don't shorten top-level comments to a single line */
  topLevelStartsOpen?: boolean
  /** Don't shorten comments to a single line while they're highlighted as new (default true) */
  expandNewComments?: boolean
  /** Shorten every comment to a single line, even if it isn't truncated. Takes precedence over the options that prevent it. */
  forceSingleLine?: boolean
  /** Don't shorten any comments to a single line */
  forceNotSingleLine?: boolean
  /** Show the whole body of top-level comments, without that affecting the replies to them */
  forceUnTruncated?: boolean
  /** Don't collapse top-level comments for having low karma or being deleted */
  forceUnCollapsed?: boolean
  /** Show the whole body of every comment */
  startExpanded?: boolean
}

interface ThreadPosition {
  isTopLevel: boolean
  /** Whether this is a draft reply, or under one */
  isInDraftReply: boolean
}

function getSingleLine(
  { item: comment }: CommentTreeNode<CommentsList>,
  { isTopLevel, isInDraftReply }: ThreadPosition,
  isLlmQuery: boolean,
  options: StandardInitialStatesOptions,
): CommentDisplayState["singleLine"] {
  const { condensed, lastCommentId, repliesStartSingleLine, topLevelStartsOpen, expandNewComments = true } = options;
  if (options.forceSingleLine || isInDraftReply) {
    return "untilExpanded";
  }
  if (options.forceNotSingleLine || options.startExpanded) {
    return "never";
  }

  const isUnimportant = condensed ? comment._id !== lastCommentId : (comment.baseScore ?? 0) < SINGLE_LINE_KARMA_THRESHOLD;
  const startsOpen = isTopLevel && topLevelStartsOpen && !isLlmQuery;
  const isShortened = (repliesStartSingleLine && !isTopLevel) || (isUnimportant && !startsOpen);
  if (!isShortened) {
    return "never";
  }
  return expandNewComments ? "whileTruncatedAndNotNew" : "whileTruncated";
}

function getTruncation(
  { isTopLevel }: ThreadPosition,
  isLlmQuery: boolean,
  options: StandardInitialStatesOptions,
): CommentDisplayState["truncation"] {
  if (options.startExpanded) {
    return "expanded";
  }
  const startTruncated = options.startTruncated || (options.totalComments ?? 0) >= POST_COMMENT_COUNT_TRUNCATE_THRESHOLD;
  if (!isLlmQuery && !(isTopLevel && startTruncated)) {
    return "inherited";
  }
  return (isTopLevel && options.forceUnTruncated) ? "repliesOnly" : "truncated";
}

function getThreadStates(
  node: CommentTreeNode<CommentsList>,
  position: ThreadPosition,
  options: StandardInitialStatesOptions,
): Array<[commentId: string, state: CommentDisplayState]> {
  const { item: comment, children } = node;
  // A comment that summoned a model starts truncated whatever the thread size, even at the top level,
  // so it and everything beneath it start as one line unless they have 10+ karma.
  const isLlmQuery = commentHasLlmReply(comment._id, children);
  const isUnwanted = comment.deleted || (comment.baseScore ?? 0) < KARMA_COLLAPSE_THRESHOLD;

  return [
    [comment._id, {
      collapsed: isUnwanted && !(position.isTopLevel && options.forceUnCollapsed),
      singleLine: getSingleLine(node, position, isLlmQuery, options),
      truncation: getTruncation(position, isLlmQuery, options),
    }],
    ...children.flatMap(child => getThreadStates(child, {
      isTopLevel: false,
      isInDraftReply: position.isInDraftReply || child.item.draft,
    }, options)),
  ];
}

/**
 * The rules for how comments are displayed that are used everywhere on the
 * site, with options for the differences between the places that they're in.
 */
export const standardInitialStates = (options: StandardInitialStatesOptions): GetInitialCommentStates => ({ tree, event, newCommentIds }) => {
  if (event === "openedParent" || event === "defaultParent") {
    const parentState: CommentDisplayState = {
      collapsed: false,
      singleLine: "never",
      truncation: event === "openedParent" ? "expanded" : "truncated",
    };
    return new Map([...newCommentIds].map(commentId => [commentId, parentState]));
  }

  // Replies that the pool loads are treated as separate threads, which the options for the comment above them don't apply to
  const threads = event === "loadedReplies" ? tree.flatMap(({ children }) => children) : tree;
  const threadOptions = event === "loadedReplies" ? { startTruncated: true } : options;

  const states = threads.flatMap(thread => getThreadStates(thread, { isTopLevel: true, isInDraftReply: false }, threadOptions));
  return new Map(states.filter(([commentId]) => newCommentIds.has(commentId)));
}
