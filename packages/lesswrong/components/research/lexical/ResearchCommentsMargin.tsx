'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import moment from '@/lib/moment-timezone';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey } from 'lexical';
import { $isMarkNode, $unwrapMarkNode, MarkNode } from '@lexical/mark';
import { useMarkNodesContext } from '@/components/editor/lexicalPlugins/suggestions/MarkNodesContext';
import { useCommentStoreContext, useCommentStore } from '@/components/lexical/commenting/CommentStoreContext';
import type { Comment, Thread } from '@/components/lexical/commenting';
import {
  CommentsComposer,
  RESOLVE_THREAD_COMMAND,
  SuggestionStatusOrActions,
  acceptSuggestionThread,
  getThreadMarkId,
  rejectSuggestionThread,
} from '@/components/lexical/plugins/CommentPlugin/CommentPluginComponents';
import { SUGGESTION_SUMMARY_KIND } from '@/components/editor/lexicalPlugins/suggestedEdits/Utils';
import { formatSuggestionSummary } from '@/components/editor/lexicalPlugins/suggestedEdits/suggestionSummaryUtils';
import ForumIcon from '@/components/common/ForumIcon';
import { useResearchCommentsMarginHostOptional } from './researchCommentsMarginContext';

const CARD_GAP = 10;
const DEFAULT_CARD_HEIGHT = 90;

const COMMENT_HEADER_CLASSES = "flex min-w-0 items-baseline gap-1.5";
const AUTHOR_CLASSES = "truncate text-[12.5px] font-semibold";
const TIME_CLASSES = "flex-none font-research-mono text-[9.5px] text-research-warm/40";
const ACTION_BUTTON_CLASSES = "flex size-5 cursor-pointer items-center justify-center rounded-[6px] border-none bg-research-canvas p-0 text-dim hover:bg-research-warm/6 hover:text-primary";

interface ThreadAnchors {
  anchors: Map<string, number>;
}

function computeCardTops(
  orderedThreads: Thread[],
  anchors: Map<string, number>,
  heights: Map<string, number>,
  activeThreadId: string | null,
): Map<string, number> {
  const tops = new Map<string, number>();
  const heightOf = (thread: Thread) => heights.get(thread.id) ?? DEFAULT_CARD_HEIGHT;

  let prevBottom = -CARD_GAP;
  for (const thread of orderedThreads) {
    const desired = anchors.get(thread.id) ?? (prevBottom + CARD_GAP);
    const top = Math.max(desired, prevBottom + CARD_GAP);
    tops.set(thread.id, top);
    prevBottom = top + heightOf(thread);
  }

  const activeIndex = activeThreadId
    ? orderedThreads.findIndex((t) => t.id === activeThreadId)
    : -1;
  if (activeIndex >= 0) {
    const active = orderedThreads[activeIndex];
    const desired = anchors.get(active.id);
    if (desired !== undefined && (tops.get(active.id) ?? 0) > desired) {
      tops.set(active.id, desired);
      let upperLimit = desired;
      for (let i = activeIndex - 1; i >= 0; i--) {
        const thread = orderedThreads[i];
        const maxTop = upperLimit - CARD_GAP - heightOf(thread);
        if ((tops.get(thread.id) ?? 0) > maxTop) tops.set(thread.id, maxTop);
        upperLimit = tops.get(thread.id) ?? maxTop;
      }
      let bottom = desired + heightOf(active);
      for (let i = activeIndex + 1; i < orderedThreads.length; i++) {
        const thread = orderedThreads[i];
        const desiredI = anchors.get(thread.id) ?? (bottom + CARD_GAP);
        const top = Math.max(desiredI, bottom + CARD_GAP);
        tops.set(thread.id, top);
        bottom = top + heightOf(thread);
      }
    }
  }

  return tops;
}

export default function ResearchCommentsMargin() {
  const [editor] = useLexicalComposerContext();
  const host = useResearchCommentsMarginHostOptional();
  const { commentStore } = useCommentStoreContext();
  const comments = useCommentStore(commentStore);
  const { markNodeMap, activeIDs } = useMarkNodesContext();

  const [anchorState, setAnchorState] = useState<ThreadAnchors>({ anchors: new Map() });
  const [cardHeights, setCardHeights] = useState<Map<string, number>>(new Map());
  const cardElsRef = useRef(new Map<string, HTMLElement>());

  // Threads of BOTH kinds: comment threads and suggestion threads. With the
  // side-comments plugin gated off for research docs and the docked panel
  // retired, the margin is the only surface carrying the suggestion
  // accept/reject actions — filtering suggestions out left them unresolvable.
  const openThreads = useMemo(
    () =>
      comments.filter(
        (c): c is Thread => c.type === 'thread' && c.status !== 'archived',
      ),
    [comments],
  );

  const setOpenThreadCount = host?.setOpenThreadCount;
  useEffect(() => {
    setOpenThreadCount?.(openThreads.length);
    return () => setOpenThreadCount?.(0);
  }, [openThreads.length, setOpenThreadCount]);

  const portalContainer = host?.portalContainer ?? null;
  const measureAnchors = useCallback(() => {
    if (!portalContainer) return;
    const containerRect = portalContainer.getBoundingClientRect();
    const next = new Map<string, number>();
    for (const thread of openThreads) {
      const markId = getThreadMarkId(thread);
      const keys = markNodeMap.get(markId);
      const firstKey = keys ? keys.values().next().value : undefined;
      const el = firstKey ? editor.getElementByKey(firstKey) : null;
      if (el) {
        next.set(thread.id, el.getBoundingClientRect().top - containerRect.top);
      }
    }
    setAnchorState((prev) => {
      if (prev.anchors.size === next.size) {
        let same = true;
        for (const [id, top] of next) {
          if (Math.abs((prev.anchors.get(id) ?? Infinity) - top) > 0.5) {
            same = false;
            break;
          }
        }
        if (same) return prev;
      }
      return { anchors: next };
    });
  }, [portalContainer, openThreads, markNodeMap, editor]);

  useLayoutEffect(() => {
    measureAnchors();
    let scheduledFrame: number | null = null;
    const scheduleMeasure = () => {
      if (scheduledFrame !== null) return;
      scheduledFrame = requestAnimationFrame(() => {
        scheduledFrame = null;
        measureAnchors();
      });
    };
    const removeUpdateListener = editor.registerUpdateListener(scheduleMeasure);
    const rootEl = editor.getRootElement();
    const observer = new ResizeObserver(scheduleMeasure);
    if (rootEl) observer.observe(rootEl);
    return () => {
      removeUpdateListener();
      observer.disconnect();
      if (scheduledFrame !== null) cancelAnimationFrame(scheduledFrame);
    };
  }, [editor, measureAnchors]);

  const heightObserverRef = useRef<ResizeObserver | null>(null);
  if (heightObserverRef.current === null && typeof ResizeObserver !== 'undefined') {
    heightObserverRef.current = new ResizeObserver((entries) => {
      setCardHeights((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const entry of entries) {
          const threadId = (entry.target as HTMLElement).dataset.threadId;
          if (!threadId) continue;
          const height = entry.target.getBoundingClientRect().height;
          if (Math.abs((next.get(threadId) ?? 0) - height) > 0.5) {
            next.set(threadId, height);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });
  }
  useEffect(() => () => heightObserverRef.current?.disconnect(), []);

  const registerCardEl = useCallback((threadId: string, el: HTMLElement | null) => {
    const existing = cardElsRef.current.get(threadId);
    if (existing && existing !== el) heightObserverRef.current?.unobserve(existing);
    if (el) {
      cardElsRef.current.set(threadId, el);
      el.dataset.threadId = threadId;
      heightObserverRef.current?.observe(el);
    } else {
      cardElsRef.current.delete(threadId);
    }
  }, []);

  const orderedThreads = useMemo(() => {
    const withAnchors = openThreads.filter((t) => anchorState.anchors.has(t.id));
    return withAnchors.sort(
      (a, b) => (anchorState.anchors.get(a.id) ?? 0) - (anchorState.anchors.get(b.id) ?? 0),
    );
  }, [openThreads, anchorState]);

  const activeThreadId = useMemo(() => {
    for (const thread of orderedThreads) {
      if (activeIDs.includes(getThreadMarkId(thread))) return thread.id;
    }
    return null;
  }, [orderedThreads, activeIDs]);

  const cardTops = useMemo(
    () => computeCardTops(orderedThreads, anchorState.anchors, cardHeights, activeThreadId),
    [orderedThreads, anchorState, cardHeights, activeThreadId],
  );

  const scrollToMark = useCallback((thread: Thread) => {
    const keys = markNodeMap.get(getThreadMarkId(thread));
    const firstKey = keys ? keys.values().next().value : undefined;
    const el = firstKey ? editor.getElementByKey(firstKey) : null;
    el?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [editor, markNodeMap]);

  const resolveThread = useCallback((thread: Thread) => {
    editor.dispatchCommand(RESOLVE_THREAD_COMMAND, {
      threadId: thread.id,
      markId: getThreadMarkId(thread),
    });
  }, [editor]);

  // Suggestion resolution is accept/reject (the suggestion machinery applies
  // or reverts the proposed edit), not the comment-thread resolve.
  const acceptSuggestion = useCallback(
    (thread: Thread) => acceptSuggestionThread(editor, thread),
    [editor],
  );
  const rejectSuggestion = useCallback(
    (thread: Thread) => rejectSuggestionThread(editor, thread),
    [editor],
  );

  const deleteThread = useCallback((thread: Thread) => {
    commentStore.deleteCommentOrThread(thread);
    const markNodeKeys = markNodeMap.get(getThreadMarkId(thread));
    if (markNodeKeys !== undefined) {
      editor.update(() => {
        for (const key of markNodeKeys) {
          const node: null | MarkNode = $getNodeByKey(key);
          if ($isMarkNode(node)) {
            node.deleteID(getThreadMarkId(thread));
            if (node.getIDs().length === 0) {
              $unwrapMarkNode(node);
            }
          }
        }
      });
    }
  }, [commentStore, editor, markNodeMap]);

  const submitReply = useCallback(
    (comment: Comment, _isInlineComment: boolean, thread?: Thread) => {
      commentStore.addComment(comment, thread);
    },
    [commentStore],
  );

  if (!portalContainer || orderedThreads.length === 0) return null;

  return createPortal(
    <>
      {orderedThreads.map((thread) => (
        <ThreadCard
          key={thread.id}
          thread={thread}
          top={cardTops.get(thread.id) ?? 0}
          active={thread.id === activeThreadId}
          registerCardEl={registerCardEl}
          onJumpToMark={scrollToMark}
          onResolve={resolveThread}
          onDelete={deleteThread}
          onAcceptSuggestion={acceptSuggestion}
          onRejectSuggestion={rejectSuggestion}
          submitReply={submitReply}
        />
      ))}
    </>,
    portalContainer,
  );
}

function ThreadCard({
  thread,
  top,
  active,
  registerCardEl,
  onJumpToMark,
  onResolve,
  onDelete,
  onAcceptSuggestion,
  onRejectSuggestion,
  submitReply,
}: {
  thread: Thread;
  top: number;
  active: boolean;
  registerCardEl: (threadId: string, el: HTMLElement | null) => void;
  onJumpToMark: (thread: Thread) => void;
  onResolve: (thread: Thread) => void;
  onDelete: (thread: Thread) => void;
  onAcceptSuggestion: (thread: Thread) => void;
  onRejectSuggestion: (thread: Thread) => void;
  submitReply: (comment: Comment, isInlineComment: boolean, thread?: Thread) => void;
}) {
  const refCallback = useCallback(
    (el: HTMLElement | null) => registerCardEl(thread.id, el),
    [registerCardEl, thread.id],
  );

  // Suggestion threads carry the proposed edit as a machine-written summary
  // comment; it renders as the card body and its author heads the card. The
  // actions are accept/reject (permission-gated inside
  // SuggestionStatusOrActions) instead of resolve/delete — deleting a
  // suggestion thread without rejecting would orphan its suggestion nodes.
  const isSuggestion = thread.threadType === 'suggestion';
  const summaryComment = isSuggestion
    ? thread.comments.find((c) => c.commentKind === SUGGESTION_SUMMARY_KIND)
    : undefined;
  const summaryText = useMemo(
    () => (summaryComment?.content ? formatSuggestionSummary(summaryComment.content) : null),
    [summaryComment?.content],
  );
  const visibleComments = thread.comments.filter(
    (c) => c.commentKind !== SUGGESTION_SUMMARY_KIND,
  );

  return (
    <div
      ref={refCallback}
      className={classNames(
        "group/margin-card pointer-events-auto absolute inset-x-0 box-border cursor-pointer rounded-[8px] border bg-research-canvas px-2.5 py-2 font-research-sans text-[13px] leading-[1.45] text-primary [transition:top_160ms_ease,border-color_120ms_cubic-bezier(0.4,0,0.2,1),box-shadow_120ms_cubic-bezier(0.4,0,0.2,1)] hover:border-research-warm/20",
        active ? "border-primary-main shadow-[0_2px_10px_light-dark(rgba(68,52,36,0.08),rgba(246,238,226,0.08))]" : "border-research-warm/10",
      )}
      style={{ top }}
      onClick={() => onJumpToMark(thread)}
    >
      <div className="absolute top-[5px] right-1.5 flex gap-0.5 opacity-0 transition-opacity duration-120 ease-standard group-hover/margin-card:opacity-100">
        {isSuggestion ? (
          <div onClick={(e) => e.stopPropagation()}>
            <SuggestionStatusOrActions
              status={thread.status ?? 'open'}
              suggestionAuthorId={summaryComment?.authorId}
              onAccept={() => onAcceptSuggestion(thread)}
              onReject={() => onRejectSuggestion(thread)}
            />
          </div>
        ) : (
          <>
            <button
              type="button"
              className={ACTION_BUTTON_CLASSES}
              onClick={(e) => { e.stopPropagation(); onResolve(thread); }}
              title="Resolve thread"
              aria-label="Resolve thread"
            >
              <ForumIcon icon="Check" className="[--icon-size:13px]" />
            </button>
            <button
              type="button"
              className={ACTION_BUTTON_CLASSES}
              onClick={(e) => { e.stopPropagation(); onDelete(thread); }}
              title="Delete thread"
              aria-label="Delete thread"
            >
              <ForumIcon icon="Close" className="[--icon-size:13px]" />
            </button>
          </>
        )}
      </div>
      {isSuggestion && summaryComment ? (
        <div className="mb-1.5 last:mb-0">
          <div className={COMMENT_HEADER_CLASSES}>
            <span className={AUTHOR_CLASSES}>{summaryComment.author}</span>
            <span className={TIME_CLASSES}>{moment(summaryComment.timeStamp).fromNow()}</span>
          </div>
          {summaryText ? <div className="wrap-anywhere whitespace-pre-wrap">{summaryText}</div> : null}
        </div>
      ) : null}
      {thread.quote ? <div className="mb-1.5 truncate border-l-2 border-research-warm/15 pl-[7px] font-serif text-[12px] text-dim italic">{thread.quote}</div> : null}
      {visibleComments.map((comment) => (
        <div key={comment.id} className="mb-1.5 last:mb-0">
          <div className={COMMENT_HEADER_CLASSES}>
            <span className={AUTHOR_CLASSES}>{comment.author}</span>
            <span className={TIME_CLASSES}>{moment(comment.timeStamp).fromNow()}</span>
          </div>
          <div className={classNames("wrap-anywhere whitespace-pre-wrap", comment.deleted && "text-dim italic")}>
            {comment.content}
          </div>
        </div>
      ))}
      <div className="relative mt-1.5 border-t border-research-warm/7 pt-1.5 [&_[contenteditable='true']]:bg-research-warm/4 [&_[contenteditable='true']]:text-[12.5px] [&>button]:top-[19px] [&>button]:right-1.5 [&>button]:flex [&>button]:size-6 [&>button]:items-center [&>button]:justify-center [&>button]:p-0 [&>div]:mx-0 [&>div]:mt-1.5 [&>div]:mb-0" onClick={(e) => e.stopPropagation()}>
        <CommentsComposer
          submitAddComment={submitReply}
          thread={thread}
          placeholder="Reply…"
        />
      </div>
    </div>
  );
}
