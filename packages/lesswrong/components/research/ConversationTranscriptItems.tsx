import React, { useMemo, useState, type ReactNode } from 'react';
import classNames from 'classnames';
import { getConversationEventChunks, isPlainRecord } from './conversationEventFormat';
import { ConversationEventRow, MetaLine } from './ConversationEventRow';
import {
  describeToolGroup,
  groupCalls,
  type TranscriptItem,
  type TranscriptRunEntry,
} from './transcriptItems';
import type { ConversationEvent } from './hooks/useConversationStream';

const HEADER_CLASSES = "flex w-full min-w-0 cursor-pointer items-baseline gap-[7px] rounded-[6px] border-none bg-transparent py-px pr-1 pl-0 text-left font-research-mono text-[11.5px] leading-[18px] text-dim transition-[background-color] duration-120 ease-standard hover:bg-research-warm/4";
const GLYPH_CLASSES = "flex-none -translate-y-px select-none";
const BODY_CLASSES = "ml-[3px] flex min-w-0 flex-col gap-0.5 border-l border-research-warm/12 pl-2.5";

export interface TranscriptItemsListProps {
  items: TranscriptItem<ConversationEvent>[];
  turnInFlight: boolean;
  renderEvent: (event: ConversationEvent) => ReactNode;
}

export const TranscriptItemsList = ({ items, turnInFlight, renderEvent }: TranscriptItemsListProps) => {
  return (
    <>
      {items.map((item) => {
        switch (item.type) {
          case 'event':
            return (
              <React.Fragment key={item.event._id ?? `e:${item.event.seq}`}>
                {renderEvent(item.event)}
              </React.Fragment>
            );
          case 'tool':
            return (
              <ToolEntryRow
                key={`t:${item.entry.event.seq}:${item.entry.kind}`}
                entry={item.entry}
              />
            );
          case 'toolGroup':
            return <ToolGroupRow key={`g:${item.key}`} entries={item.entries} />;
          case 'subagent':
            return (
              <SubagentRow
                key={`s:${item.key}`}
                item={item}
                turnInFlight={turnInFlight}
                renderEvent={renderEvent}
              />
            );
        }
      })}
    </>
  );
};

const ToolEntryRow = ({ entry }: { entry: TranscriptRunEntry<ConversationEvent> }) => {
  if (entry.kind === 'call') {
    return <MetaLine eventKind="assistant" chunk={entry.chunk} />;
  }
  return <ConversationEventRow event={entry.event} />;
};

const ToolGroupRow = ({ entries }: { entries: TranscriptRunEntry<ConversationEvent>[] }) => {
  const [expanded, setExpanded] = useState(false);
  const calls = useMemo(() => groupCalls(entries), [entries]);
  const label = useMemo(() => describeToolGroup(calls), [calls]);
  const failedCount = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.kind === 'result' &&
          getConversationEventChunks(e.event).some((c) => c.kind === 'tool_result' && c.isError),
      ).length,
    [entries],
  );
  return (
    <div>
      <button
        type="button"
        className={HEADER_CLASSES}
        aria-expanded={expanded}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setExpanded((v) => !v);
        }}
        onMouseDown={(e) => e.preventDefault()}
      >
        <span className={classNames(GLYPH_CLASSES, "text-primary-main")}>{expanded ? '▾' : '▸'}</span>
        <span className="min-w-0 flex-1 truncate">
          {label}
          {failedCount > 0 ? <span className="text-error-main"> · {failedCount} failed</span> : null}
        </span>
      </button>
      {expanded ? (
        <div className={BODY_CLASSES}>
          {entries.map((entry, i) => (
            <ToolEntryRow key={i} entry={entry} />
          ))}
        </div>
      ) : null}
    </div>
  );
};

const SubagentRow = ({
  item,
  turnInFlight,
  renderEvent,
}: {
  item: Extract<TranscriptItem<ConversationEvent>, { type: 'subagent' }>;
  turnInFlight: boolean;
  renderEvent: (event: ConversationEvent) => ReactNode;
}) => {
  const [expanded, setExpanded] = useState(false);

  const running = item.resultEvent === undefined && turnInFlight;
  const input = item.call?.chunk.toolInput;
  const description =
    isPlainRecord(input) && typeof input.description === 'string'
      ? input.description
      : isPlainRecord(input) && typeof input.prompt === 'string'
        ? input.prompt
        : null;
  const agentLabel =
    isPlainRecord(input) && typeof input.subagent_type === 'string'
      ? `${input.subagent_type} agent`
      : item.call
        ? 'Subagent'
        : 'Subagent (earlier)';

  const latestActivity = useMemo(() => {
    if (!running) return null;
    for (let i = item.events.length - 1; i >= 0; i--) {
      const chunks = getConversationEventChunks(item.events[i]);
      const last = chunks[chunks.length - 1];
      if (last && last.text.trim().length > 0) {
        return last.text.trim().replace(/\s+/g, ' ').slice(0, 160);
      }
    }
    return null;
  }, [running, item.events]);

  return (
    <div>
      <button
        type="button"
        className={HEADER_CLASSES}
        aria-expanded={expanded}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setExpanded((v) => !v);
        }}
        onMouseDown={(e) => e.preventDefault()}
      >
        <span className={classNames(GLYPH_CLASSES, "text-primary-main")}>{expanded ? '▾' : '▸'}</span>
        <span className="flex-none font-semibold text-research-warm/60">
          {running ? '◌ ' : ''}
          {agentLabel}
        </span>
        <span className="min-w-0 flex-1 truncate">
          {description ? `${description} · ` : ''}
          {item.events.length} events
          {latestActivity ? ` · ${latestActivity}` : ''}
        </span>
      </button>
      {expanded ? (
        <div className={BODY_CLASSES}>
          <TranscriptItemsList items={item.items} turnInFlight={turnInFlight} renderEvent={renderEvent} />
          {item.resultEvent ? (
            <>
              <div className="mt-1 font-research-mono text-[9.5px] font-semibold tracking-[0.08em] text-research-warm/50 uppercase">Report</div>
              <ConversationEventRow event={item.resultEvent} />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
