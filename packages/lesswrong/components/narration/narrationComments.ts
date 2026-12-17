import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { isCommentNarratable } from "@/lib/narration/narratableComments";
import type { CommentTreeNode } from "@/lib/utils/unflatten";
import { getClassName } from '@/lib/jssStyles';
import type { AnswerStyles } from '@/components/questions/Answer';
import type { CommentBodyStyles } from '@/components/comments/CommentsItem/CommentBody';
import type { CommentPermalinkStyles } from '@/components/comments/CommentPermalink';

/**
 * What the narration player and a post page's comments know about each other.
 * The player and the comments are in distant parts of the page, and a comment
 * needs to find out that it's being read without everything around it
 * rendering again, so this is shared through module-level values rather than
 * props or context: the post page publishes its comments here for the player
 * to traverse, and the player says which comment it's reading, for that
 * comment to expand.
 *
 * "Comments" here includes a question's answers, and the replies to them.
 */

/**
 * Where on a post page a comment is displayed: in the comments section below
 * the post, or in the widget above the post that shows the comment that the
 * page's URL links to, with some of the replies to it. A comment can be in
 * both at once. Narration reads it in one of them, and goes on from there to
 * what's displayed after it in the same place.
 */
export type NarrationCommentPlace = "commentsSection"|"permalinkWidget";

export interface NarrationCommentEntry {
  place: NarrationCommentPlace
  comment: CommentsList
  /** The comments that this one is nested under, outermost first */
  ancestors: CommentsList[]
}

/** A comment, or a reply under it, is where narration has got to */
export type NarrationCommentFocus = "self"|"descendant";

/** The element that has a comment's ID: a CommentsNode, or the top part of an Answer */
const COMMENT_ELEMENT_SELECTOR = `.comments-node, .${getClassName<AnswerStyles>("Answer", "answer")}`;
const COMMENT_BODY_SELECTOR = `.${getClassName<CommentBodyStyles>("CommentBody", "root")}`;
const PERMALINK_WIDGET_SELECTOR = `.${getClassName<CommentPermalinkStyles>("CommentPermalink", "root")}`;
/**
 * The permalink widget's comments don't have their IDs as element IDs, because
 * the comments section's copies of them do, so they're found by this
 * attribute, which every CommentsNode has.
 */
const COMMENT_ID_ATTRIBUTE = "data-comment-id";

/**
 * Which place the comments inside it are displayed in. They're taken to be in
 * the comments section unless the permalink widget is around them.
 */
export const NarrationCommentPlaceContext = createContext<NarrationCommentPlace>("commentsSection");

let commentsSectionTree: Array<CommentTreeNode<CommentsList>> = [];
/**
 * The comment that the permalink widget is for and the replies to it that the
 * widget was given. It doesn't display all of those replies, and it nests them
 * differently when it leaves some out, so which ones it's displaying and in
 * what order is read from the page.
 */
let permalinkWidgetCommentsById = new Map<string, CommentsList>();
/** The comment being narrated. Null when no comment is. */
let focusedComment: NarrationCommentEntry|null = null;
const focusListeners = new Set<() => void>();

function flattenCommentTree(nodes: Array<CommentTreeNode<CommentsList>>, ancestors: CommentsList[]): NarrationCommentEntry[] {
  return nodes.flatMap(node => [
    { place: "commentsSection", comment: node.item, ancestors },
    ...flattenCommentTree(node.children, [...ancestors, node.item]),
  ]);
}

function getPermalinkWidgetCommentElements(): Element[] {
  return Array.from(document.querySelector(PERMALINK_WIDGET_SELECTOR)?.querySelectorAll(`[${COMMENT_ID_ATTRIBUTE}]`) ?? []);
}

/** The comments that a comment in the permalink widget is a reply under, as far up as the one that the widget is for */
function getPermalinkWidgetAncestors(comment: CommentsList): CommentsList[] {
  const parent = comment.parentCommentId ? permalinkWidgetCommentsById.get(comment.parentCommentId) : undefined;
  return parent ? [...getPermalinkWidgetAncestors(parent), parent] : [];
}

function getPermalinkWidgetEntries(): NarrationCommentEntry[] {
  return getPermalinkWidgetCommentElements().flatMap((commentElement): NarrationCommentEntry[] => {
    const comment = permalinkWidgetCommentsById.get(commentElement.getAttribute(COMMENT_ID_ATTRIBUTE) ?? "");
    return comment ? [{ place: "permalinkWidget", comment, ancestors: getPermalinkWidgetAncestors(comment) }] : [];
  });
}

/** The comments in one of the places that the post page has them, in the order they're displayed */
function getDisplayedComments(place: NarrationCommentPlace): NarrationCommentEntry[] {
  return place === "commentsSection" ? flattenCommentTree(commentsSectionTree, []) : getPermalinkWidgetEntries();
}

/**
 * Comments with no karma, and replies under them, aren't read unless the
 * listener asked for them: `unlockedCommentIds` are the ones they asked for.
 */
function isSkippedForLowKarma({ comment, ancestors }: NarrationCommentEntry, unlockedCommentIds: ReadonlySet<string>): boolean {
  return [...ancestors, comment].some(
    threadComment => (threadComment.baseScore ?? 0) <= 0 && !unlockedCommentIds.has(threadComment._id)
  );
}

/**
 * Makes the comments below a post the ones that narration continues into
 * from it. The tree has to be everything that the page displays there, in the
 * order that it's displayed: on a question, the answers and then the comments.
 */
export function usePublishedNarrationComments(commentTree: Array<CommentTreeNode<CommentsList>>) {
  useEffect(() => {
    commentsSectionTree = commentTree;
    return () => {
      if (commentsSectionTree === commentTree) {
        commentsSectionTree = [];
      }
    };
  }, [commentTree]);
}

/**
 * Makes the comment that the permalink widget is showing, and the replies
 * that it displays under it, ones that can be narrated where they are in the
 * widget. `comment` is the one that the widget is for.
 */
export function usePublishedPermalinkNarrationComments(comment: CommentWithRepliesFragment|null|undefined) {
  useEffect(() => {
    const widgetComments: CommentsList[] = comment ? [comment, ...comment.latestChildren] : [];
    const commentsById = new Map(widgetComments.map(widgetComment => [widgetComment._id, widgetComment]));
    permalinkWidgetCommentsById = commentsById;
    return () => {
      if (permalinkWidgetCommentsById === commentsById) {
        permalinkWidgetCommentsById = new Map();
      }
    };
  }, [comment]);
}

export function findNarrationComment(place: NarrationCommentPlace, commentId: string): NarrationCommentEntry|null {
  return getDisplayedComments(place).find(entry => entry.comment._id === commentId) ?? null;
}

/**
 * The comment that's read after the given one in the place that it's in (or
 * first in that place, if null). Null if there are no more there, or if the
 * given comment is no longer displayed there. A retracted comment is never the
 * next one: it's only read if playback is started in it. The replies under it
 * are read as usual.
 */
export function getNextNarrationComment(
  place: NarrationCommentPlace,
  afterCommentId: string|null,
  unlockedCommentIds: ReadonlySet<string>,
): NarrationCommentEntry|null {
  const entries = getDisplayedComments(place);
  const afterIndex = entries.findIndex(entry => entry.comment._id === afterCommentId);
  if (afterCommentId !== null && afterIndex < 0) {
    return null;
  }
  return entries.slice(afterIndex + 1).find(
    entry => isCommentNarratable(entry.comment) && !entry.comment.retracted && !isSkippedForLowKarma(entry, unlockedCommentIds)
  ) ?? null;
}

function findCommentElement(place: NarrationCommentPlace, commentId: string): Element|null {
  if (place === "commentsSection") {
    return document.getElementById(commentId);
  }
  return getPermalinkWidgetCommentElements().find(
    commentElement => commentElement.getAttribute(COMMENT_ID_ATTRIBUTE) === commentId
  ) ?? null;
}

/**
 * The element holding the comment's text, where the comment is displayed in
 * the given place. This skips the bodies of other comments that are displayed
 * inside the comment's element: its replies, and the parent comment if that's
 * being shown above it.
 */
export function findCommentBodyElement(place: NarrationCommentPlace, commentId: string): Element|null {
  const commentElement = findCommentElement(place, commentId);
  const bodyElements = Array.from(commentElement?.querySelectorAll(COMMENT_BODY_SELECTOR) ?? []);
  return bodyElements.find(bodyElement => bodyElement.closest(COMMENT_ELEMENT_SELECTOR) === commentElement) ?? null;
}

/** The displayed comment whose text the element is part of, if any, in the place that the element is in */
export function findNarrationCommentForElement(element: Element): NarrationCommentEntry|null {
  const commentElement = element.closest(COMMENT_BODY_SELECTOR)?.closest(COMMENT_ELEMENT_SELECTOR);
  if (!commentElement) {
    return null;
  }
  const place: NarrationCommentPlace = commentElement.closest(PERMALINK_WIDGET_SELECTOR) ? "permalinkWidget" : "commentsSection";
  const commentId = place === "permalinkWidget" ? commentElement.getAttribute(COMMENT_ID_ATTRIBUTE) : commentElement.id;
  return commentId ? findNarrationComment(place, commentId) : null;
}

export function setNarrationFocusedComment(entry: NarrationCommentEntry|null) {
  focusedComment = entry;
  for (const listener of focusListeners) {
    listener();
  }
}

function subscribeToNarrationFocus(listener: () => void): () => void {
  focusListeners.add(listener);
  return () => {
    focusListeners.delete(listener);
  };
}

function getNarrationCommentFocus(place: NarrationCommentPlace, commentId: string): NarrationCommentFocus|null {
  if (focusedComment?.place !== place) {
    return null;
  }
  if (focusedComment.comment._id === commentId) {
    return "self";
  }
  return focusedComment.ancestors.some(ancestor => ancestor._id === commentId) ? "descendant" : null;
}

function getServerNarrationCommentFocus(): null {
  return null;
}

/**
 * Whether narration is reading this comment or one of the replies under it,
 * in the place that the component calling this is displaying it
 */
export function useNarrationCommentFocus(commentId: string): NarrationCommentFocus|null {
  const place = useContext(NarrationCommentPlaceContext);
  return useSyncExternalStore(
    subscribeToNarrationFocus,
    () => getNarrationCommentFocus(place, commentId),
    getServerNarrationCommentFocus,
  );
}
