import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { useTracking } from '@/lib/analyticsEvents';
import { scrollFocusOnElement } from '@/lib/scrollUtils';
import { useOnSearchHotkey } from '@/components/common/withGlobalKeydown';
import { useMessages } from '@/components/common/withMessages';
import { scrollToElementInContainer } from '@/components/hooks/useModalScroll';
import { useNarratedComment } from '@/components/narration/narrationComments';
import { HIGHLIGHT_DURATION } from '../CommentFrame';
import { useCommentLinkState } from '../CommentsItem/useCommentLink';
import { useCommentPoolComments, useCommentPoolDispatch, useCommentPoolDisplay } from './CommentPoolContext';
import type { CommentDisplayNode } from './commentPoolDisplay';
import type { CommentPoolEntry } from './commentPoolTree';

function findNode(nodes: CommentDisplayNode[], { comment, ancestorIds }: CommentPoolEntry): CommentDisplayNode|undefined {
  const parentNode = ancestorIds.reduce<CommentDisplayNode[]>(
    (siblings, ancestorId) => siblings.find(node => node.comment._id === ancestorId)?.children ?? [],
    nodes,
  );
  return parentNode.find(node => node.comment._id === comment._id);
}

function isInViewport(element: HTMLElement): boolean {
  const { top } = element.getBoundingClientRect();
  return top >= 0 && top <= window.innerHeight;
}

function scrollToComment(commentId: string, scrollContainer: HTMLElement|null) {
  const element = document.getElementById(commentId);
  if (!element || isInViewport(element)) {
    return;
  }
  if (scrollContainer) {
    scrollToElementInContainer(scrollContainer, element);
  } else {
    scrollFocusOnElement({ id: commentId, options: { behavior: "smooth" } });
  }
}

/** Analytics for a comment being expanded, which should be used before expanding it */
export function useCaptureCommentExpanded(): (node: CommentDisplayNode) => void {
  const { captureEvent } = useTracking();
  return useCallback(({ comment, isExpandable }: CommentDisplayNode) => {
    if (isExpandable) {
      captureEvent("commentExpanded", { postId: comment.postId, commentId: comment._id, draft: comment.draft });
    }
  }, [captureEvent]);
}

/**
 * Makes a pool's comments respond to things outside of the pool: links to
 * comments, narration, and searching in the page. This is part of
 * CommentPoolThreads rather than the provider so that it only happens while the
 * comments are on the page, since most of it involves scrolling to them.
 */
export function useCommentPoolEffects({ ignoreUrl, scrollContainerRef }: {
  ignoreUrl: boolean,
  scrollContainerRef?: RefObject<HTMLElement|null>,
}) {
  const dispatch = useCommentPoolDispatch();
  const { entriesById, revealComment } = useCommentPoolComments();
  const {
    nodes, treeOptions, expandAllOnSearch, revealTarget, focusedComment, requestedCommentIds, isLoadingList, isLoadingMissingComments,
  } = useCommentPoolDisplay();
  const captureCommentExpanded = useCaptureCommentExpanded();
  const { flash } = useMessages();
  const { linkedCommentId, scrollToCommentId } = useCommentLinkState();
  const narratedComment = useNarratedComment();

  // Another copy of these comments might be elsewhere on the page, in which
  // case that's the one that has the DOM IDs, and that links are to.
  const isLinkTarget = !treeOptions.noDOMId;
  const respondsToUrl = isLinkTarget && !ignoreUrl;

  const showComment = (entry: CommentPoolEntry) => {
    const node = findNode(nodes, entry);
    if (node) {
      captureCommentExpanded(node);
    }
    dispatch({ type: "showComment", commentId: entry.comment._id, ancestorIds: entry.ancestorIds });
  }

  useOnSearchHotkey(() => {
    if (expandAllOnSearch) {
      dispatch({ type: "expandAll" });
    }
  });

  useEffect(() => {
    if (!revealTarget) {
      return;
    }
    const { commentId } = revealTarget;
    const entry = entriesById.get(commentId);
    if (entry) {
      showComment(entry);
      dispatch({ type: "focusComment", commentId });
    } else if (isLoadingList || isLoadingMissingComments) {
      return;
    } else if (!requestedCommentIds.includes(commentId)) {
      dispatch({ type: "requestComment", commentId });
    } else {
      dispatch({ type: "cancelReveal" });
      flash("That comment isn't available");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealTarget, entriesById, requestedCommentIds, isLoadingList, isLoadingMissingComments]);

  useEffect(() => {
    if (!focusedComment) {
      return;
    }
    if (isLinkTarget) {
      scrollToComment(focusedComment.commentId, scrollContainerRef?.current ?? null);
    }
    const timeout = setTimeout(() => dispatch({ type: "endFocus" }), HIGHLIGHT_DURATION * 1000);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedComment]);

  // The comment might not be loaded yet when the hash changes, but once it has
  // been scrolled to, it shouldn't be again when the comments are updated.
  const lastHashCommentIdRef = useRef<string|null>(null);
  useEffect(() => {
    if (lastHashCommentIdRef.current !== scrollToCommentId) {
      lastHashCommentIdRef.current = null;
    }
    if (respondsToUrl && !lastHashCommentIdRef.current && entriesById.has(scrollToCommentId)) {
      lastHashCommentIdRef.current = scrollToCommentId;
      revealComment(scrollToCommentId);
    }
  }, [respondsToUrl, scrollToCommentId, entriesById, revealComment]);

  // Permalinked comments are shown at the top of the page
  useEffect(() => {
    if (respondsToUrl && linkedCommentId && entriesById.has(linkedCommentId)) {
      window.scrollTo({ top: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedCommentId]);

  useEffect(() => {
    const entry = narratedComment ? entriesById.get(narratedComment.comment._id) : undefined;
    if (entry) {
      showComment(entry);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narratedComment]);
}
