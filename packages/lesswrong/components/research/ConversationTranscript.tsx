'use client';

import React, { useMemo } from 'react';
import classNames from 'classnames';
import { ConversationEventRow } from './ConversationEventRow';
import { TranscriptItemsList } from './ConversationTranscriptItems';
import { buildTranscriptItems } from './transcriptItems';
import { ResearchQuestionCard } from './ResearchQuestionCard';
import { collectAskUserQuestionAnswers, extractAskUserQuestion, toolResultToolUseId } from './researchAskUserQuestion';
import { useTranscriptScroll } from './hooks/useTranscriptScroll';
import type { ConversationEvent, StreamStatus } from './hooks/useConversationStream';
import { RESEARCH_SCROLLBARS_CLASSES } from '@/components/research/researchSharedStyles';

function toolResultAnswersAsked(event: ConversationEvent, askedToolUseIds: Set<string>): boolean {
  const id = toolResultToolUseId(event);
  return id !== null && askedToolUseIds.has(id);
}

const STATUS_LINE_CLASSES = "mt-1.5 flex items-baseline gap-[7px] font-research-mono text-[11.5px]";

interface ConversationTranscriptProps {
  conversationId: string;
  events: ConversationEvent[];
  turnInFlight: boolean;
  status: StreamStatus;
  error: string | null;
  hasMoreOlder: boolean;
  loadingOlder: boolean;
  loadOlder: () => void;
  maxContentWidth?: number;
}

export const ConversationTranscript = ({
  conversationId,
  events,
  turnInFlight,
  status,
  error,
  hasMoreOlder,
  loadingOlder,
  loadOlder,
  maxContentWidth,
}: ConversationTranscriptProps) => {
  const { scrollRef, contentRef, onScroll } = useTranscriptScroll({
    events,
    resetKey: conversationId,
    hasMoreOlder,
    loadingOlder,
    loadOlder,
  });

  const { prompts, hiddenEventIds } = useMemo(() => {
    const answers = collectAskUserQuestionAnswers(events);
    const askedToolUseIds = new Set<string>();
    let lastResultIdx = -1;
    for (let i = 0; i < events.length; i++) {
      if (events[i].kind === 'result') lastResultIdx = i;
      const prompt = extractAskUserQuestion(events[i]);
      if (prompt) askedToolUseIds.add(prompt.toolUseId);
    }

    const promptMap = new Map<string, { prompt: ReturnType<typeof extractAskUserQuestion>; answers: Record<string, string> | null; actionable: boolean }>();
    const hidden = new Set<string>();
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const prompt = extractAskUserQuestion(event);
      if (prompt) {
        const answered = answers.get(prompt.toolUseId) ?? null;
        const actionable = !answered && turnInFlight && lastResultIdx < i;
        const key = event._id ?? `${event.conversationId}:${event.seq}`;
        promptMap.set(key, { prompt, answers: answered, actionable });
        continue;
      }
      if (event.kind === 'tool_result' && toolResultAnswersAsked(event, askedToolUseIds)) {
        hidden.add(event._id ?? `${event.conversationId}:${event.seq}`);
      }
    }
    return { prompts: promptMap, hiddenEventIds: hidden };
  }, [events, turnInFlight]);

  const transcriptItems = useMemo(
    () =>
      buildTranscriptItems(events, {
        isSpecialEvent: (event) => {
          const key = event._id ?? `${event.conversationId}:${event.seq}`;
          return prompts.has(key) || hiddenEventIds.has(key);
        },
      }),
    [events, prompts, hiddenEventIds],
  );

  return (
    <div className={classNames(
      RESEARCH_SCROLLBARS_CLASSES,
      "min-h-0 flex-1 overflow-y-auto pt-2.5 pr-0.5 pb-3 pl-0 [overflow-anchor:none]",
    )} ref={scrollRef} onScroll={onScroll}>
      <div
        className="flex flex-col"
        ref={contentRef}
        style={maxContentWidth ? { maxWidth: maxContentWidth, marginLeft: 'auto', marginRight: 'auto', width: '100%' } : undefined}
      >
        {events.length === 0 && !turnInFlight ? (
          <div className="px-0 py-2 text-[13px] text-dim italic">
            {status === 'loading' ? 'Loading transcript…' : 'No output yet.'}
          </div>
        ) : null}
        <TranscriptItemsList
          items={transcriptItems}
          turnInFlight={turnInFlight}
          renderEvent={(event) => {
            const key = event._id ?? `${event.conversationId}:${event.seq}`;
            const question = prompts.get(key);
            if (question?.prompt) {
              return (
                <ResearchQuestionCard
                  key={key}
                  conversationId={conversationId}
                  prompt={question.prompt}
                  answers={question.answers}
                  actionable={question.actionable}
                />
              );
            }
            if (hiddenEventIds.has(key)) return null;
            return <ConversationEventRow key={key} event={event} />;
          }}
        />
        {turnInFlight ? (
          <div className={classNames(STATUS_LINE_CLASSES, "text-dim")}>
            <span className="animate-[workingPulse_1.4s_ease-in-out_infinite] text-primary-main">✻</span>
            <span>working…</span>
          </div>
        ) : null}
        {status === 'error' && error ? (
          <div className={classNames(STATUS_LINE_CLASSES, "text-error-main")} title={error}>
            ✕ {error}
          </div>
        ) : null}
      </div>
    </div>
  );
};
