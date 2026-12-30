'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useMutation } from '@apollo/client/react';
import { type NodeKey } from 'lexical';
import { useStyles } from '@/components/hooks/useStyles';
import { useStopLexicalEventPropagation } from '@/components/editor/lexicalPlugins/useStopLexicalEventPropagation';
import { useConversationStream, type ConversationEvent } from '@/components/research/hooks/useConversationStream';
import { useMarkConversationRead } from '@/components/research/hooks/useMarkConversationRead';
import { useResearchEditorEnvironment, usePendingConversation } from './ResearchEditorContext';
import { useResearchWorkspaceApiOptional } from '../researchWorkspaceContext';
import {
  getConversationEventChunks,
  isVisibleConversationEvent,
  renderChunkMarkdownToHtml,
} from '../conversationEventFormat';
import { ConversationTranscript } from '../ConversationTranscript';
import { ConversationActions } from '../ConversationActions';
import ChatComposer from '../ChatComposer';
import ContentStyles from '@/components/common/ContentStyles';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import ForumIcon from '@/components/common/ForumIcon';
import { PanelRightIcon } from '../PanelRightIcon';
import { htmlToTextDefault } from '@/lib/htmlToText';
import { sanitize } from '@/lib/utils/sanitize';
import { randomId } from '@/lib/random';
import { useMessages } from '@/components/common/withMessages';
import { isSandboxWarmingError } from '../sandboxWarming';
import { researchSharedStyles } from '@/components/research/researchSharedStyles';

const ResearchConversationBlockQuery = gql(`
  query ResearchConversationBlockInfo($conversationId: String!) {
    researchConversation(selector: { _id: $conversationId }) {
      result {
        _id
        title
        presentationHtml
        userTurnCount
      }
    }
  }
`);

const ContinueResearchConversationFromBlockMutation = gql(`
  mutation ContinueResearchConversationFromBlock($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {
    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {
      conversationId
    }
  }
`);

const CancelResearchConversationFromBlockMutation = gql(`
  mutation CancelResearchConversationFromBlock($conversationId: String!) {
    cancelResearchConversation(conversationId: $conversationId) {
      conversationId
    }
  }
`);

/**
 * The inline conversation surface. Two states:
 *
 * - BLURRED ("presentation orientation"): a one-line monospace header over
 *   the conversation's presentation — agent-authored `presentationHtml` when
 *   set, else the last assistant message as prose, clamped with a fade. Reads
 *   as part of the document; a faint left rule is the only chrome.
 * - FOCUSED: click in (or jump from the sidebar/palette) and the block
 *   expands in place to a scrollable Claude Code-style transcript with a
 *   pinned composer, capped at ~70vh. Click out (or Esc) collapses it back.
 */
const ROOT_CLASSES = classNames(
  "relative mx-0 my-3.5 rounded-[12px] border-t border-r border-b border-l-2 border-t-research-warm/7 border-r-research-warm/7 border-b-research-warm/7 bg-research-chat-surface px-3.5 pt-2 pb-2.5 transition-[border-color] duration-160 ease-standard [corner-shape:squircle] [.spoilers:not(:hover)_&]:border-(color:--lw-background-color-panel-spoiler-block) [.spoilers:not(:hover)_&]:text-(color:--lw-background-color-panel-spoiler-block) [.spoilers:not(:hover)_&]:**:border-(color:--lw-background-color-panel-spoiler-block)! [.spoilers:not(:hover)_&]:**:bg-transparent! [.spoilers:not(:hover)_&]:**:text-(color:--lw-background-color-panel-spoiler-block)! [.spoilers:not(:hover)_&]:[&_svg]:opacity-0",
  // The block renders inside the document's contenteditable, which sets
  // `white-space: pre-wrap` (Lexical's default). Without this reset every
  // newline in the rendered markdown HTML becomes a visible blank line.
  "whitespace-normal",
);

const HEADER_CLASSES = "flex min-h-[26px] flex-none items-center gap-[7px] font-research-mono text-[11px] text-dim select-none";
const PULSE_DOT_CLASSES = "size-[7px] flex-none animate-[researchPulse_1.4s_ease-in-out_infinite] rounded-full bg-primary-main";
const HEADER_BUTTON_CLASSES = "flex-none cursor-pointer rounded-[6px] border-none bg-transparent font-research-mono text-[10.5px] leading-[1.4] whitespace-nowrap text-dim hover:bg-research-warm/6 hover:text-primary";
const COLLAPSE_BUTTON_CLASSES = "flex size-5 items-center justify-center p-0";

interface AgentBlockComponentProps {
  nodeKey: NodeKey;
  conversationId: string;
  producedByConversationId: string | null;
}

export default function AgentBlockComponent({ nodeKey: _nodeKey, conversationId, producedByConversationId }: AgentBlockComponentProps) {
  useResearchEditorEnvironment();
  const pending = usePendingConversation(conversationId);
  const wasPendingRef = useRef(false);
  if (pending) wasPendingRef.current = true;

  const fromAgent = !!producedByConversationId;

  if (!conversationId || pending) {
    return (
      <div
        className={classNames(ROOT_CLASSES, fromAgent ? "border-l-research-green/35" : "border-l-research-warm/14")}
        data-testid="research-agent-block-pending"
      >
        <div className={HEADER_CLASSES}>
          <span className={PULSE_DOT_CLASSES} aria-label="Sending query" />
          <span className="min-w-0 truncate">
            {pending ? htmlToTextDefault(pending.promptHtml) : 'Sending query…'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <ActiveAgentBlock
      conversationId={conversationId}
      fromAgent={fromAgent}
      justDispatched={wasPendingRef.current}
    />
  );
}

interface ActiveAgentBlockProps {
  conversationId: string;
  fromAgent: boolean;
  justDispatched: boolean;
}

function ActiveAgentBlock({ conversationId, fromAgent, justDispatched }: ActiveAgentBlockProps) {
  const env = useResearchEditorEnvironment();
  const workspace = useResearchWorkspaceApiOptional();
  const { flash } = useMessages();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  const pendingFocusScrollRef = useRef(false);
  const manualFocusRef = useRef(false);
  const [sending, setSending] = useState(false);

  const {
    events, status, error, turnInFlight, hasMoreOlder, loadingOlder, loadOlder,
    markTurnExpected, injectOptimisticEvent, clearOptimistic, refresh,
  } = useConversationStream(conversationId);

  useEffect(() => {
    if (justDispatched) markTurnExpected();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useStopLexicalEventPropagation(rootRef);

  const { data: conversationData, refetch: refetchConversation } = useQuery(ResearchConversationBlockQuery, {
    variables: { conversationId },
    fetchPolicy: 'cache-and-network',
  });
  const conversation = conversationData?.researchConversation?.result;

  const markConversationRead = useMarkConversationRead();
  useEffect(() => {
    if (focused) markConversationRead(conversationId);
  }, [focused, conversationId, markConversationRead]);

  const wasInFlightRef = useRef(false);
  useEffect(() => {
    if (wasInFlightRef.current && !turnInFlight) {
      void refetchConversation();
      if (focused) markConversationRead(conversationId);
    }
    wasInFlightRef.current = turnInFlight;
  }, [turnInFlight, refetchConversation, focused, conversationId, markConversationRead]);

  const visibleEvents = useMemo(
    () => events.filter(isVisibleConversationEvent),
    [events],
  );
  const windowUserTurnCount = useMemo(
    () => events.reduce((n, e) => (e.kind === 'user' ? n + 1 : n), 0),
    [events],
  );
  const userTurnCount = Math.max(conversation?.userTurnCount ?? 0, windowUserTurnCount);

  const focusRequest = workspace?.conversationFocusRequest ?? null;
  useEffect(() => {
    if (focusRequest && focusRequest.conversationId === conversationId) {
      setFocused(true);
      pendingFocusScrollRef.current = true;
      workspace?.ackConversationFocus(focusRequest.nonce);
    }
  }, [focusRequest, conversationId, workspace]);

  useLayoutEffect(() => {
    if (!focused) return;
    if (manualFocusRef.current) {
      manualFocusRef.current = false;
      rootRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    if (!pendingFocusScrollRef.current) return;
    pendingFocusScrollRef.current = false;
    const root = rootRef.current;
    if (!root) return;
    const snap = () => rootRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    snap();
    const observer = new ResizeObserver(snap);
    observer.observe(root);
    // The document editor's body — NOT `[contenteditable]`, which would match
    // the block's own contenteditable="false" decorator wrapper first.
    const editorBody = root.closest('[contenteditable="true"]');
    if (editorBody) observer.observe(editorBody);
    const stopAnchoring = () => observer.disconnect();
    const interactionEvents = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const;
    for (const eventName of interactionEvents) {
      window.addEventListener(eventName, stopAnchoring, { capture: true, passive: true });
    }
    return () => {
      stopAnchoring();
      for (const eventName of interactionEvents) {
        window.removeEventListener(eventName, stopAnchoring, { capture: true });
      }
    };
  }, [focused]);

  const blurBlock = useCallback(() => {
    setFocused(false);
  }, []);

  useEffect(() => {
    if (!focused) return;
    const onPointerDown = (e: PointerEvent) => {
      const root = rootRef.current;
      if (root && e.target instanceof Node && !root.contains(e.target)) {
        if (e.target instanceof Element && e.target.closest('[data-research-popover]')) return;
        blurBlock();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [focused, blurBlock]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !focused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') blurBlock();
    };
    root.addEventListener('keydown', onKeyDown);
    return () => root.removeEventListener('keydown', onKeyDown);
  }, [focused, blurBlock]);

  const [continueConversation] = useMutation(ContinueResearchConversationFromBlockMutation);
  const [cancelConversation] = useMutation(CancelResearchConversationFromBlockMutation);

  const handleSend = useCallback(async (promptHtml: string) => {
    if (sending) return;
    setSending(true);
    try {
      markTurnExpected();
      injectOptimisticEvent({
        _id: `optimistic:user:${randomId()}`,
        conversationId,
        seq: -1,
        kind: 'user',
        claudeMessageUuid: null,
        payload: { type: 'user', message: { role: 'user', content: htmlToTextDefault(promptHtml) } },
        createdAt: new Date().toISOString(),
      });
      await continueConversation({
        variables: { conversationId, promptHtml, activeDocumentId: env.documentId },
      });
      refresh();
    } catch (err) {
      clearOptimistic();
      if (isSandboxWarmingError(err)) {
        flash({ messageString: 'The sandbox is still starting up — try again in a moment.' });
      } else {
        // eslint-disable-next-line no-console
        console.error('[research] conversation send failed', err);
        flash({ messageString: 'Failed to send message — try again.', type: 'error' });
      }
      throw err;
    } finally {
      setSending(false);
    }
  }, [sending, conversationId, env.documentId, continueConversation, markTurnExpected, injectOptimisticEvent, clearOptimistic, refresh, flash]);

  const handleCancel = useCallback(async () => {
    await cancelConversation({ variables: { conversationId } });
  }, [cancelConversation, conversationId]);

  const handleFocusClick = useCallback(() => {
    if (!focused) {
      manualFocusRef.current = true;
      setFocused(true);
    }
  }, [focused]);

  const handleCollapseClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    blurBlock();
  }, [blurBlock]);

  const title = conversation?.title ?? 'Conversation';
  const headerGlyph = turnInFlight
    ? <span className={PULSE_DOT_CLASSES} aria-label="Agent is responding" />
    : status === 'error'
      ? <span className="flex-none text-error-main" title={error ?? 'error'}>✕</span>
      : null;

  return (
    <div
      ref={rootRef}
      className={classNames(
        ROOT_CLASSES,
        !focused && !fromAgent && "border-l-research-warm/14",
        focused ? "flex max-h-[72vh] min-h-[140px] flex-col border-l-research-green/65" : "cursor-pointer hover:border-l-research-warm/28",
        fromAgent && !focused && "border-l-research-green/35",
      )}
      onClick={handleFocusClick}
      data-testid="research-agent-block"
    >
      <div className={classNames(HEADER_CLASSES, focused && "mb-0.5 border-b border-research-warm/7 pb-[7px]")}>
        {headerGlyph}
        <span className="min-w-0 truncate">{title}</span>
        <span className="flex-none text-research-warm/40">
          · {userTurnCount} {userTurnCount === 1 ? 'turn' : 'turns'}
        </span>
        <span className="flex-1" />
        {focused ? (
          <>
            {turnInFlight ? (
              <button type="button" className="flex-none cursor-pointer rounded-[6px] border-none bg-transparent px-1.5 py-0.5 font-research-mono text-[10.5px] leading-[1.4] whitespace-nowrap text-dim hover:bg-research-warm/6 hover:text-primary" onClick={handleCancel}>
                ■ stop
              </button>
            ) : null}
            <ConversationActions conversationId={conversationId} projectId={env.projectId} />
            {workspace ? (
              <>
                <button
                  type="button"
                  className={classNames(HEADER_BUTTON_CLASSES, COLLAPSE_BUTTON_CLASSES)}
                  onClick={(e) => {
                    e.stopPropagation();
                    workspace.openConversationChat(conversationId);
                  }}
                  title="Open in side panel"
                  aria-label="Open in side panel"
                >
                  <PanelRightIcon className="block text-[13px]" />
                </button>
                <button
                  type="button"
                  className={classNames(HEADER_BUTTON_CLASSES, COLLAPSE_BUTTON_CLASSES)}
                  onClick={(e) => {
                    e.stopPropagation();
                    workspace.openConversationChat(conversationId, { fullscreen: true });
                  }}
                  title="Open full screen"
                  aria-label="Open full screen"
                >
                  <ForumIcon icon="Fullscreen" className="[--icon-size:13px]" />
                </button>
              </>
            ) : null}
            <button
              type="button"
              className={classNames(HEADER_BUTTON_CLASSES, COLLAPSE_BUTTON_CLASSES)}
              onClick={handleCollapseClick}
              title="Collapse (Esc)"
              aria-label="Collapse"
            >
              <ForumIcon icon="Close" className="[--icon-size:13px]" />
            </button>
          </>
        ) : null}
      </div>
      {focused ? (
        <>
          <ConversationTranscript
            conversationId={conversationId}
            events={visibleEvents}
            turnInFlight={turnInFlight}
            status={status}
            error={error}
            hasMoreOlder={hasMoreOlder}
            loadingOlder={loadingOlder}
            loadOlder={loadOlder}
          />
          <div className="flex-none pr-1.5">
            <ChatComposer
              projectId={env.projectId}
              disabled={sending}
              onSubmit={handleSend}
            />
          </div>
        </>
      ) : (
        <BlurredPresentation
          events={visibleEvents}
          turnInFlight={turnInFlight}
          status={status}
          presentationHtml={conversation?.presentationHtml ?? null}
        />
      )}
    </div>
  );
}

interface BlurredPresentationProps {
  events: ConversationEvent[];
  turnInFlight: boolean;
  status: string;
  presentationHtml: string | null;
}

function BlurredPresentation({ events, turnInFlight, status, presentationHtml }: BlurredPresentationProps) {
  const researchClasses = useStyles(researchSharedStyles);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);

  const html = useMemo(() => {
    if (presentationHtml) return sanitize(presentationHtml);
    const lastAssistantText = getLastAssistantText(events);
    return lastAssistantText ? renderChunkMarkdownToHtml(lastAssistantText) : null;
  }, [presentationHtml, events]);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (el) setOverflowing(el.scrollHeight > el.clientHeight + 1);
  }, [html]);

  const latestActivity = turnInFlight ? getLatestActivityLine(events) : null;

  return (
    <>
      {html ? (
        <div
          ref={bodyRef}
          className={classNames(
            "relative mt-0.5 max-h-[200px] overflow-hidden",
            overflowing && "mask-[linear-gradient(to_bottom,var(--lw-color-always-black)_calc(100%_-_32px),transparent_100%)]",
          )}
        >
          <ContentStyles contentType="llmChat" className={classNames(
            researchClasses.chatProse,
            "font-research-sans text-[14.5px] leading-[1.6] text-primary",
          )}>
            <ContentItemBody dangerouslySetInnerHTML={{ __html: html }} />
          </ContentStyles>
        </div>
      ) : !turnInFlight ? (
        <div className="text-[13px] text-dim italic">
          {status === 'loading' ? 'Loading…' : 'No output yet.'}
        </div>
      ) : null}
      {latestActivity ? (
        <div className="mt-1 flex min-w-0 items-baseline gap-[7px] font-research-mono text-[11.5px] text-dim">
          <span className="flex-none text-primary-main">✻</span>
          <span className="min-w-0 flex-1 truncate">{latestActivity}</span>
        </div>
      ) : null}
    </>
  );
}

function getLastAssistantText(events: ConversationEvent[]): string | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i];
    if (event.kind !== 'assistant') continue;
    const text = getConversationEventChunks(event)
      .filter((c) => c.kind === 'text')
      .map((c) => c.text)
      .join('\n\n')
      .trim();
    if (text) return text;
  }
  return null;
}

function getLatestActivityLine(events: ConversationEvent[]): string {
  for (let i = events.length - 1; i >= 0; i--) {
    const chunks = getConversationEventChunks(events[i]);
    const chunk = chunks.find((c) => c.text.trim().length > 0);
    if (chunk) {
      const compact = chunk.text.trim().replace(/\s+/g, ' ');
      return compact.length > 160 ? compact.slice(0, 160).trimEnd() + '…' : compact;
    }
  }
  return 'working…';
}
