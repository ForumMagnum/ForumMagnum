'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from '@/lib/crud/useQuery';
import { useMutation } from '@apollo/client/react';
import classNames from 'classnames';
import moment from '@/lib/moment-timezone';
import { useMessages } from '@/components/common/withMessages';
import { retryWhileSandboxWarming } from './sandboxWarming';
import { formatBytes } from './formatBytes';

const SandboxStatsQuery = gql(`
  query ResearchSandboxStats($conversationId: String!) {
    researchSandboxStats(conversationId: $conversationId) {
      running
      cpuPct
      memUsed
      memTotal
      diskUsed
      diskTotal
      hibernatingSince
    }
  }
`);

const RestartResearchSandboxMutation = gql(`
  mutation RestartResearchSandbox($conversationId: String!) {
    restartResearchSandbox(conversationId: $conversationId) {
      running
    }
  }
`);

const POLL_MS = 5000;

const ROOT_CLASSES = "flex flex-none items-center gap-3.5 overflow-hidden border-t border-research-warm/8 px-3 py-[5px] font-research-mono text-[10.5px] whitespace-nowrap text-dim select-none";
const LABEL_CLASSES = "tracking-[0.04em] text-research-warm/45";

interface MeterProps {
  fraction: number | null;
}

const Meter = ({ fraction }: MeterProps) => {
  if (fraction == null) return null;
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  return (
    <span className="h-1 w-11 flex-none overflow-hidden rounded-[2px] bg-research-warm/12">
      <span
        className={classNames("block h-full rounded-[2px]", fraction >= 0.9 ? "bg-error-main" : "bg-primary-main")}
        style={{ width: `${pct}%` }}
      />
    </span>
  );
};

interface SandboxStatsFooterProps {
  conversationId: string;
}

export const SandboxStatsFooter = ({ conversationId }: SandboxStatsFooterProps) => {
  const { flash } = useMessages();
  const { data, refetch } = useQuery(SandboxStatsQuery, {
    variables: { conversationId },
    pollInterval: POLL_MS,
  });
  const [restartSandbox] = useMutation(RestartResearchSandboxMutation);
  const [restarting, setRestarting] = useState(false);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => { unmountedRef.current = true; };
  }, []);

  const handleRestart = useCallback(async () => {
    if (restarting) return;
    setRestarting(true);
    try {
      const result = await retryWhileSandboxWarming(
        () => restartSandbox({ variables: { conversationId } }),
        () => unmountedRef.current,
      );
      if (result) await refetch();
    } catch (err) {
      if (!unmountedRef.current) {
        // eslint-disable-next-line no-console
        console.error('[research] restart sandbox failed', err);
        flash({ messageString: `Failed to restart sandbox: ${(err as Error).message}`, type: 'error' });
      }
    } finally {
      if (!unmountedRef.current) setRestarting(false);
    }
  }, [restarting, conversationId, restartSandbox, refetch, flash]);

  const stats = data?.researchSandboxStats;
  if (!stats) return null;

  if (!stats.running) {
    const since = stats.hibernatingSince
      ? ` since ${moment(stats.hibernatingSince).format('MMM D, h:mm A')}`
      : '';
    return (
      <div className={ROOT_CLASSES}>
        <span className="overflow-hidden text-ellipsis text-research-warm/45 italic">Instance hibernating{since}</span>
        <button
          type="button"
          className="ml-auto flex-none cursor-pointer rounded-[6px] border-none bg-transparent px-1.5 py-0.5 font-research-mono text-[10.5px] leading-[1.4] text-dim hover:bg-research-warm/6 hover:text-primary disabled:cursor-default disabled:opacity-50"
          disabled={restarting}
          onClick={handleRestart}
          title="Resume this conversation's sandbox"
        >
          {restarting ? 'starting…' : 'restart'}
        </button>
      </div>
    );
  }

  const memFraction = stats.memUsed != null && stats.memTotal ? stats.memUsed / stats.memTotal : null;
  const diskFraction = stats.diskUsed != null && stats.diskTotal ? stats.diskUsed / stats.diskTotal : null;
  const hasAny = stats.cpuPct != null || memFraction != null || diskFraction != null;
  if (!hasAny) return null;

  return (
    <div className={ROOT_CLASSES}>
      {stats.cpuPct != null ? (
        <span className="flex min-w-0 items-center gap-1.5">
          <span className={LABEL_CLASSES}>CPU</span>
          <Meter fraction={stats.cpuPct / 100} />
          <span className="text-dim">{stats.cpuPct.toFixed(0)}%</span>
        </span>
      ) : null}
      {memFraction != null ? (
        <span className="flex min-w-0 items-center gap-1.5">
          <span className={LABEL_CLASSES}>MEM</span>
          <Meter fraction={memFraction} />
          <span className="text-dim">{formatBytes(stats.memUsed!)} / {formatBytes(stats.memTotal!)}</span>
        </span>
      ) : null}
      {diskFraction != null ? (
        <span className="flex min-w-0 items-center gap-1.5">
          <span className={LABEL_CLASSES}>DISK</span>
          <Meter fraction={diskFraction} />
          <span className="text-dim">{formatBytes(stats.diskUsed!)} / {formatBytes(stats.diskTotal!)}</span>
        </span>
      ) : null}
    </div>
  );
};
