'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gql } from '@/lib/generated/gql-codegen';
import { useApolloClient, useLazyQuery, useMutation } from '@apollo/client/react';
import { useMessages } from '@/components/common/withMessages';
import { isSandboxWarmingError, retryWhileSandboxWarming } from './sandboxWarming';
import { ResearchEnvironmentsByProjectQuery } from './researchEnvironmentsQuery';

const SaveResearchEnvironmentMutation = gql(`
  mutation SaveResearchEnvironment($conversationId: String!, $withConversation: Boolean!) {
    saveResearchEnvironment(conversationId: $conversationId, withConversation: $withConversation) {
      data { _id label sourceEventId createdAt }
    }
  }
`);

const MintDevPreviewUrlMutation = gql(`
  mutation MintDevPreviewUrl($conversationId: String!) {
    mintDevPreviewUrl(conversationId: $conversationId) {
      url
    }
  }
`);

const ResearchSandboxRunningQuery = gql(`
  query ResearchSandboxRunning($conversationId: String!) {
    researchSandboxRunning(conversationId: $conversationId)
  }
`);

const BUTTON_CLASSES = "shrink-0 cursor-pointer rounded-[6px] border-none bg-transparent px-1.5 py-0.5 font-research-mono text-[10.5px] leading-[1.4] whitespace-nowrap text-dim hover:bg-research-warm/6 hover:text-primary disabled:cursor-default disabled:opacity-50";
const MENU_ITEM_CLASSES = "block w-full cursor-pointer border-none bg-transparent px-2.5 py-1.5 text-left font-research-mono text-[11px] leading-[1.4] whitespace-nowrap text-primary no-underline hover:bg-research-warm/6";

type RestartMenuState = 'idle' | 'starting' | 'ready';

interface RestartMenuAnchor {
  right: number;
  top: number;
}

interface RestartSandboxMenuProps {
  anchor: RestartMenuAnchor;
  state: RestartMenuState;
  readyUrl: string | null;
  onRestart: () => void;
  onClose: () => void;
}

const RestartSandboxMenu = ({ anchor, state, readyUrl, onRestart, onClose }: RestartSandboxMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && e.target instanceof Node && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    // data-research-popover: exempts the menu from the agent block's
    // click-out collapse (the portal lives outside the block root, so without
    // it the block blurs — unmounting this menu — before the click lands).
    <div
      ref={menuRef}
      className="fixed z-1000 overflow-hidden rounded-[8px] border border-research-warm/16 bg-research-chat-surface shadow-[0_4px_16px_light-dark(rgba(68,52,36,0.14),rgba(246,238,226,0.14))]"
      style={{ right: anchor.right, top: anchor.top }}
      data-research-popover=""
    >
      {state === 'idle' && (
        <button type="button" className={MENU_ITEM_CLASSES} onClick={onRestart}>
          Restart sandbox
        </button>
      )}
      {state === 'starting' && (
        <div className="px-2.5 py-1.5 font-research-mono text-[11px] leading-[1.4] whitespace-nowrap text-dim">Starting sandbox…</div>
      )}
      {state === 'ready' && readyUrl && (
        <a
          className={MENU_ITEM_CLASSES}
          href={readyUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClose}
        >
          Open preview
        </a>
      )}
    </div>,
    document.body,
  );
};

export function ConversationActions({ conversationId, projectId }: {
  conversationId: string;
  projectId: string;
}) {
  const { flash } = useMessages();
  const apollo = useApolloClient();
  const [saveEnvironment] = useMutation(SaveResearchEnvironmentMutation);
  const [mintPreview] = useMutation(MintDevPreviewUrlMutation);
  const [checkRunning] = useLazyQuery(ResearchSandboxRunningQuery, { fetchPolicy: 'network-only' });
  const [busy, setBusy] = useState(false);
  const [restartMenu, setRestartMenu] = useState<RestartMenuAnchor | null>(null);
  const [restartState, setRestartState] = useState<RestartMenuState>('idle');
  const [readyUrl, setReadyUrl] = useState<string | null>(null);
  const previewButtonRef = useRef<HTMLButtonElement>(null);
  const restartAbortRef = useRef(false);

  const handleSave = useCallback(async (withConversation: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await saveEnvironment({ variables: { conversationId, withConversation } });
      const saved = result.data?.saveResearchEnvironment?.data;
      // Surface the new environment everywhere immediately (sidebar snapshots,
      // the env selector — both read this exact query) by prepending it to the
      // cached list (the byProject view sorts createdAt desc). This must be a
      // targeted cache write, NOT an evict + refetch: evicting the field made
      // the crud useQuery's SSR/suspense machinery re-serve the stale
      // SSR-captured list over the refetch, so the fresh snapshot appeared and
      // then vanished until a full reload.
      if (saved) {
        apollo.cache.updateQuery(
          { query: ResearchEnvironmentsByProjectQuery, variables: { projectId } },
          (existing) => {
            if (!existing?.researchEnvironments?.results) return existing;
            const results = existing.researchEnvironments.results;
            if (results.some((env) => env._id === saved._id)) return existing;
            return {
              ...existing,
              researchEnvironments: {
                ...existing.researchEnvironments,
                results: [saved, ...results],
              },
            };
          },
        );
      }
      const label = saved?.label;
      flash({ messageString: label ? `Saved environment "${label}"` : 'Saved environment', type: 'success' });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[research] save environment failed', err);
      flash({ messageString: `Failed to save environment: ${(err as Error).message}`, type: 'error' });
    } finally {
      setBusy(false);
    }
  }, [busy, conversationId, projectId, saveEnvironment, apollo, flash]);

  const closeRestartMenu = useCallback(() => {
    restartAbortRef.current = true;
    setRestartMenu(null);
    setRestartState('idle');
    setReadyUrl(null);
  }, []);

  const openRestartMenu = useCallback(() => {
    const rect = previewButtonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setRestartMenu({ right: window.innerWidth - rect.right, top: rect.bottom + 4 });
    setRestartState('idle');
    setReadyUrl(null);
  }, []);

  const handleRestart = useCallback(async () => {
    restartAbortRef.current = false;
    setRestartState('starting');
    let result;
    try {
      result = await retryWhileSandboxWarming(
        () => mintPreview({ variables: { conversationId } }),
        () => restartAbortRef.current,
      );
    } catch (err) {
      closeRestartMenu();
      // eslint-disable-next-line no-console
      console.error('[research] restart sandbox failed', err);
      flash({ messageString: `Failed to restart sandbox: ${(err as Error).message}`, type: 'error' });
      return;
    }
    if (!result) return;
    const url = result.data?.mintDevPreviewUrl?.url;
    if (!url) {
      closeRestartMenu();
      flash({ messageString: 'Could not open a preview link.', type: 'error' });
      return;
    }
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (opened) {
      closeRestartMenu();
    } else {
      setReadyUrl(url);
      setRestartState('ready');
    }
  }, [conversationId, mintPreview, flash, closeRestartMenu]);

  const handlePreview = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const check = await checkRunning({ variables: { conversationId } });
      if (!check.data?.researchSandboxRunning) {
        openRestartMenu();
        return;
      }
      const result = await mintPreview({ variables: { conversationId } });
      const url = result.data?.mintDevPreviewUrl?.url;
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        flash({ messageString: 'Could not open a preview link.', type: 'error' });
      }
    } catch (err) {
      if (isSandboxWarmingError(err)) {
        openRestartMenu();
        return;
      }
      // eslint-disable-next-line no-console
      console.error('[research] mint preview failed', err);
      flash({ messageString: `Failed to open preview: ${(err as Error).message}`, type: 'error' });
    } finally {
      setBusy(false);
    }
  }, [busy, conversationId, checkRunning, mintPreview, openRestartMenu, flash]);

  return (
    <div className="flex shrink-0 flex-nowrap items-center justify-end gap-0.5">
      <button
        type="button"
        className={BUTTON_CLASSES}
        disabled={busy}
        onClick={() => handleSave(true)}
        title="Save this sandbox as a reusable environment, including the conversation"
      >
        save+chat
      </button>
      <button
        type="button"
        className={BUTTON_CLASSES}
        disabled={busy}
        onClick={() => handleSave(false)}
        title="Save this sandbox as a reusable environment, without the conversation"
      >
        save
      </button>
      <button
        type="button"
        ref={previewButtonRef}
        className={BUTTON_CLASSES}
        disabled={busy}
        onClick={handlePreview}
        title="Open the sandbox's dev-server preview"
      >
        preview
      </button>
      {restartMenu && (
        <RestartSandboxMenu
          anchor={restartMenu}
          state={restartState}
          readyUrl={readyUrl}
          onRestart={handleRestart}
          onClose={closeRestartMenu}
        />
      )}
    </div>
  );
}
