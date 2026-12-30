'use client';

import React, { useCallback, useMemo, useState } from 'react';
import classNames from 'classnames';
import moment from '@/lib/moment-timezone';
import { useTimezone } from '@/components/common/withTimezone';
import { useStyles } from '@/components/hooks/useStyles';
import { getConversationEventChunks, type ConversationEventChunk } from './conversationEventFormat';
import { ChunkContent } from './ChunkContent';
import type { ConversationEvent } from './hooks/useConversationStream';
import { researchSharedStyles } from '@/components/research/researchSharedStyles';

const SUMMARY_MAX_CHARS = 200;

const ROW_CLASSES = "flex min-w-0 flex-col gap-0.5 wrap-anywhere";

interface ConversationEventRowProps {
  event: ConversationEvent;
}

export const ConversationEventRow = React.memo(function ConversationEventRow({
  event,
}: ConversationEventRowProps) {
  const researchClasses = useStyles(researchSharedStyles);
  const { timezone } = useTimezone();
  const chunks = getConversationEventChunks(event);
  if (chunks.length === 0) return null;

  const timestampTitle = moment(event.createdAt).tz(timezone).format('LLL z');

  if (event.kind === 'user') {
    return (
      <div className={classNames(ROW_CLASSES, "mx-0 mt-3 mb-1 first:mt-0")} title={timestampTitle}>
        {chunks.map((chunk, i) =>
          chunk.kind === 'text' ? (
            <div key={i} className="grid grid-cols-[auto_1fr] items-baseline gap-x-2 rounded-[8px] border border-research-warm/12 py-1.5 pr-2.5 pl-[9px] text-[13px] leading-[1.5] text-primary">
              <span className="font-research-mono text-[11px] text-research-warm/45 select-none">❯</span>
              <ChunkContent chunk={chunk} className={classNames(
                researchClasses.chatProse,
                "font-research-sans text-[13.5px]",
              )} />
            </div>
          ) : (
            <MetaLine key={i} eventKind={event.kind} chunk={chunk} />
          ),
        )}
      </div>
    );
  }

  const rowKindClass = event.kind === 'assistant' ? "mx-0 my-1.5" : "mx-0 my-px";
  return (
    <div className={classNames(ROW_CLASSES, rowKindClass)} title={timestampTitle}>
      {chunks.map((chunk, i) =>
        event.kind === 'assistant' && chunk.kind === 'text' ? (
          <ChunkContent key={i} chunk={chunk} className={classNames(
            researchClasses.chatProse,
            "font-research-sans text-[14.5px] leading-[1.6] wrap-anywhere text-primary",
          )} />
        ) : (
          <MetaLine key={i} eventKind={event.kind} chunk={chunk} />
        ),
      )}
    </div>
  );
});

interface MetaLineMeta {
  glyph: string;
  glyphClass?: 'tool' | 'error';
  label: string;
  summary: string;
  indented: boolean;
  thinking: boolean;
}

function getMetaLineMeta(eventKind: string, chunk: ConversationEventChunk): MetaLineMeta {
  if (eventKind === 'error') {
    return { glyph: '✕', glyphClass: 'error', label: 'error', summary: summarizeText(chunk.text), indented: false, thinking: false };
  }
  switch (chunk.kind) {
    case 'thinking':
      return { glyph: '✻', label: 'thinking', summary: summarizeText(chunk.text), indented: false, thinking: true };
    case 'tool_use': {
      const { name, args } = splitToolCall(chunk.text);
      return { glyph: '⏺', glyphClass: 'tool', label: name, summary: summarizeText(args), indented: false, thinking: false };
    }
    case 'tool_result':
      return { glyph: '⎿', label: '', summary: summarizeText(chunk.text), indented: true, thinking: false };
    default:
      return { glyph: '·', label: eventKind, summary: summarizeText(chunk.text), indented: false, thinking: false };
  }
}

export function MetaLine({
  eventKind,
  chunk,
}: {
  eventKind: string;
  chunk: ConversationEventChunk;
}) {
  const researchClasses = useStyles(researchSharedStyles);
  const [expanded, setExpanded] = useState(false);
  const meta = useMemo(() => getMetaLineMeta(eventKind, chunk), [eventKind, chunk]);

  const toggleExpanded = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    setExpanded((value) => !value);
  }, []);

  return (
    <div className={classNames("min-w-0", meta.indented && "pl-4")}>
      <button
        type="button"
        className="flex w-full min-w-0 cursor-pointer items-baseline gap-[7px] rounded-[6px] border-none bg-transparent py-px pr-1 pl-0 text-left font-research-mono text-[11.5px] leading-[18px] text-dim transition-[background-color] duration-120 ease-standard hover:bg-research-warm/4"
        aria-expanded={expanded}
        onClick={toggleExpanded}
        onMouseDown={(e) => e.preventDefault()}
      >
        <span
          className={classNames(
            "flex-none select-none",
            meta.glyphClass !== 'tool' && meta.glyphClass !== 'error' && "text-research-warm/45",
            meta.glyphClass === 'tool' && "text-primary-main",
            meta.glyphClass === 'error' && "text-error-main",
          )}
        >
          {meta.glyph}
        </span>
        {meta.label ? (
          <span className={classNames(
            "flex-none font-semibold",
            meta.glyphClass === 'error' ? "text-error-main" : "text-research-warm/60",
          )}>
            {meta.label}
          </span>
        ) : null}
        <span className={classNames("min-w-0 flex-1 truncate", meta.thinking && "italic")}>
          {meta.summary}
        </span>
      </button>
      {expanded ? (
        <div className={classNames(
          "mt-0.5 mr-0 mb-1 ml-4 max-h-60 overflow-y-auto border-l-2 border-research-warm/10 px-[9px] py-1.5 leading-[1.55] wrap-anywhere",
          chunk.kind === 'thinking' ? "font-research-sans text-[13.5px] whitespace-normal text-research-warm/60 italic" : "font-research-mono text-[11.5px] whitespace-pre-wrap text-dim",
        )}>
          {chunk.kind === 'thinking' ? (
            <ChunkContent chunk={chunk} className={researchClasses.chatProse} />
          ) : (
            chunk.text
          )}
        </div>
      ) : null}
    </div>
  );
}

function splitToolCall(text: string): { name: string; args: string } {
  const parenIdx = text.indexOf('(');
  if (parenIdx === -1) return { name: text, args: '' };
  let args = text.slice(parenIdx + 1);
  if (args.endsWith(')')) args = args.slice(0, -1);
  return { name: text.slice(0, parenIdx), args };
}

function summarizeText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const compact = trimmed.replace(/\s+/g, ' ');
  return compact.length > SUMMARY_MAX_CHARS
    ? compact.slice(0, SUMMARY_MAX_CHARS).trimEnd() + '…'
    : compact;
}
