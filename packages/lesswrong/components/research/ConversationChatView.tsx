'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useMutation } from '@apollo/client/react';
import { useMessages } from '@/components/common/withMessages';
import { htmlToTextDefault } from '@/lib/htmlToText';
import { randomId } from '@/lib/random';
import ForumIcon from '@/components/common/ForumIcon';
import { useConversationStream } from './hooks/useConversationStream';
import { useMarkConversationRead } from './hooks/useMarkConversationRead';
import { isVisibleConversationEvent } from './conversationEventFormat';
import { ConversationTranscript } from './ConversationTranscript';
import { ConversationActions } from './ConversationActions';
import ChatComposer from './ChatComposer';
import { PanelRightIcon } from './PanelRightIcon';
import { SandboxStatsFooter } from './SandboxStatsFooter';
import { SandboxFileBrowser } from './SandboxFileBrowser';
import { SandboxFileViewer } from './SandboxFileViewer';
import { useResearchWorkspaceApiOptional } from './researchWorkspaceContext';
import { isSandboxWarmingError } from './sandboxWarming';

const ConversationChatViewQuery = gql(`
  query ConversationChatViewInfo($conversationId: String!) {
    researchConversation(selector: { _id: $conversationId }) {
      result {
        _id
        title
      }
    }
  }
`);

const ContinueResearchConversationFromChatViewMutation = gql(`
  mutation ContinueResearchConversationFromChatView($conversationId: String!, $promptHtml: String!, $activeDocumentId: String!) {
    continueResearchConversation(conversationId: $conversationId, promptHtml: $promptHtml, activeDocumentId: $activeDocumentId) {
      conversationId
    }
  }
`);

const CancelResearchConversationFromChatViewMutation = gql(`
  mutation CancelResearchConversationFromChatView($conversationId: String!) {
    cancelResearchConversation(conversationId: $conversationId) {
      conversationId
    }
  }
`);

const FULLSCREEN_CONTENT_MAX_WIDTH = 780;

const HEADER_BUTTON_CLASSES = "shrink-0 cursor-pointer rounded-[6px] border-none bg-transparent font-research-mono text-[10.5px] leading-[1.4] whitespace-nowrap text-dim hover:bg-research-warm/6 hover:text-primary";
const ICON_BUTTON_CLASSES = "flex size-[22px] items-center justify-center p-0";

interface ConversationChatViewProps {
  conversationId: string;
  projectId: string;
  activeDocumentId: string | null;
  variant: 'panel' | 'fullscreen';
  onClose: () => void;
  onToggleFullscreen: () => void;
  onOpenInDocument: () => void;
}

export const ConversationChatView = ({
  conversationId,
  projectId,
  activeDocumentId,
  variant,
  onClose,
  onToggleFullscreen,
  onOpenInDocument,
}: ConversationChatViewProps) => {
  const { flash } = useMessages();
  const workspace = useResearchWorkspaceApiOptional();
  const [sending, setSending] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);

  const {
    events, status, error, turnInFlight, hasMoreOlder, loadingOlder, loadOlder,
    markTurnExpected, injectOptimisticEvent, clearOptimistic, refresh,
  } = useConversationStream(conversationId);

  const { data: conversationData, refetch: refetchConversation } = useQuery(ConversationChatViewQuery, {
    variables: { conversationId },
    fetchPolicy: 'cache-and-network',
  });
  const title = conversationData?.researchConversation?.result?.title ?? 'Conversation';

  const markConversationRead = useMarkConversationRead();
  useEffect(() => {
    markConversationRead(conversationId);
  }, [conversationId, markConversationRead]);

  const wasInFlightRef = useRef(false);
  useEffect(() => {
    if (wasInFlightRef.current && !turnInFlight) {
      void refetchConversation();
      markConversationRead(conversationId);
    }
    wasInFlightRef.current = turnInFlight;
  }, [turnInFlight, refetchConversation, conversationId, markConversationRead]);

  const visibleEvents = useMemo(
    () => events.filter(isVisibleConversationEvent),
    [events],
  );

  const [continueConversation] = useMutation(ContinueResearchConversationFromChatViewMutation);
  const [cancelConversation] = useMutation(CancelResearchConversationFromChatViewMutation);

  const handleSend = useCallback(async (promptHtml: string) => {
    if (sending || !activeDocumentId) return;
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
        variables: { conversationId, promptHtml, activeDocumentId },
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
  }, [sending, conversationId, activeDocumentId, continueConversation, markTurnExpected, injectOptimisticEvent, clearOptimistic, refresh, flash]);

  const handleCancel = useCallback(async () => {
    await cancelConversation({ variables: { conversationId } });
  }, [cancelConversation, conversationId]);

  useEffect(() => {
    if (variant !== 'fullscreen') return;
    // Inner overlays (file viewer, icon picker) claim their Escape by
    // preventDefault on the capture phase; skip those so one keypress closes
    // only the innermost surface.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onToggleFullscreen();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variant, onToggleFullscreen]);

  const headerGlyph = turnInFlight
    ? <span className="size-[7px] flex-none animate-[researchPulse_1.4s_ease-in-out_infinite] rounded-full bg-primary-main" aria-label="Agent is responding" />
    : status === 'error'
      ? <span className="flex-none text-error-main" title={error ?? 'error'}>✕</span>
      : null;

  const fileView = workspace?.sandboxFileView ?? null;
  const fileViewForThisConversation =
    fileView && fileView.conversationId === conversationId ? fileView : null;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-research-chat-surface">
      <div className="flex min-h-5 flex-none items-center gap-[7px] border-b border-research-warm/8 px-2.5 py-2 font-research-mono text-[11px] text-dim select-none">
        {headerGlyph}
        <span className="min-w-0 truncate text-primary">{title}</span>
        <span className="flex-1" />
        {turnInFlight ? (
          <button type="button" className="shrink-0 cursor-pointer rounded-[6px] border-none bg-transparent px-1.5 py-0.5 font-research-mono text-[10.5px] leading-[1.4] whitespace-nowrap text-dim hover:bg-research-warm/6 hover:text-primary" onClick={handleCancel}>
            ■ stop
          </button>
        ) : null}
        <ConversationActions conversationId={conversationId} projectId={projectId} />
        <button
          type="button"
          className={classNames(
            ICON_BUTTON_CLASSES,
            "shrink-0 cursor-pointer rounded-[6px] border-none font-research-mono text-[10.5px] leading-[1.4] whitespace-nowrap hover:bg-research-warm/6 hover:text-primary",
            filesOpen ? "bg-research-warm/10 text-primary" : "bg-transparent text-dim",
          )}
          onClick={() => setFilesOpen((v) => !v)}
          title={filesOpen ? 'Hide files' : 'Show files'}
          aria-label="Toggle file browser"
          aria-pressed={filesOpen}
        >
          <PanelRightIcon className="block text-[15px]" />
        </button>
        <button
          type="button"
          className={classNames(HEADER_BUTTON_CLASSES, ICON_BUTTON_CLASSES)}
          onClick={onOpenInDocument}
          title="Open at its place in the document"
          aria-label="Open in document"
        >
          <ForumIcon icon="Document" className="[--icon-size:14px]" />
        </button>
        <button
          type="button"
          className={classNames(HEADER_BUTTON_CLASSES, ICON_BUTTON_CLASSES)}
          onClick={onToggleFullscreen}
          title={variant === 'fullscreen' ? 'Exit full screen (Esc)' : 'Open full screen'}
          aria-label={variant === 'fullscreen' ? 'Exit full screen' : 'Open full screen'}
        >
          <ForumIcon icon={variant === 'fullscreen' ? 'FullscreenExit' : 'Fullscreen'} className="[--icon-size:14px]" />
        </button>
        <button
          type="button"
          className={classNames(HEADER_BUTTON_CLASSES, ICON_BUTTON_CLASSES)}
          onClick={onClose}
          title="Close"
          aria-label="Close"
        >
          <ForumIcon icon="Close" className="[--icon-size:14px]" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-row">
        <div className={variant === 'fullscreen' ? "relative flex min-h-0 min-w-0 flex-1 flex-col bg-research-chat-surface pt-3" : "flex min-h-0 min-w-0 flex-1 flex-col bg-research-chat-surface px-3.5 pt-2.5 pb-3"}>
          {variant !== 'fullscreen' && filesOpen ? (
            <SandboxFileBrowser conversationId={conversationId} />
          ) : (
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
                maxContentWidth={variant === 'fullscreen' ? FULLSCREEN_CONTENT_MAX_WIDTH : undefined}
              />
              <div className={variant === 'fullscreen' ? "mx-auto my-0 box-border w-full max-w-[780px] flex-none px-6 pt-0.5 pb-4" : "flex-none pt-0.5"}>
                <ChatComposer
                  projectId={projectId}
                  disabled={sending || !activeDocumentId}
                  onSubmit={handleSend}
                />
              </div>
            </>
          )}
          {variant === 'fullscreen' && fileViewForThisConversation ? (
            <SandboxFileViewer
              conversationId={conversationId}
              path={fileViewForThisConversation.path}
              onClose={() => workspace?.closeSandboxFile()}
            />
          ) : null}
        </div>
        {variant === 'fullscreen' && filesOpen ? (
          <div className="flex min-h-0 w-[340px] flex-none flex-col overflow-hidden border-l border-research-warm/8 px-2.5 pt-2.5 pb-3">
            <SandboxFileBrowser conversationId={conversationId} />
          </div>
        ) : null}
      </div>
      <SandboxStatsFooter conversationId={conversationId} />
    </div>
  );
};
