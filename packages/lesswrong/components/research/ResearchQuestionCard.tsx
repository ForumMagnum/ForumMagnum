'use client';

import React, { useCallback, useMemo, useState } from 'react';
import classNames from 'classnames';
import { gql } from '@/lib/generated/gql-codegen';
import { useMutation } from '@apollo/client/react';
import { useMessages } from '@/components/common/withMessages';
import type { AskUserQuestionItem, AskUserQuestionPrompt } from './researchAskUserQuestion';

const AnswerResearchQuestionMutation = gql(`
  mutation AnswerResearchConversationQuestion($conversationId: String!, $toolUseId: String!, $answersJson: String!) {
    answerResearchConversationQuestion(conversationId: $conversationId, toolUseId: $toolUseId, answersJson: $answersJson) {
      ok
      expired
    }
  }
`);

const OTHER = '__other__';

const OPTION_CLASSES = "flex w-full items-start gap-2 rounded-[8px] border px-2.5 py-[7px] text-left font-research-sans text-[13px] leading-[1.4] text-primary transition-[border-color,background-color] duration-120 ease-standard [corner-shape:squircle]";
const OPTION_SELECTED_CLASSES = "border-primary-main bg-research-warm/4";
const OPTION_DISABLED_CLASSES = "cursor-default opacity-75 hover:border-research-warm/14";
const OPTION_MARK_CLASSES = "mt-px size-3.5 flex-none text-center font-research-mono text-[11px] leading-3.5 text-primary-main select-none";
const NOTE_CLASSES = "font-research-mono text-[11px] text-dim";

type Selection = {
  labels: Set<string>;
  otherChosen: boolean;
  otherText: string;
};

function emptySelection(): Selection {
  return { labels: new Set(), otherChosen: false, otherText: '' };
}

function answerForQuestion(q: AskUserQuestionItem, sel: Selection): string {
  const parts = q.options.filter((o) => sel.labels.has(o.label)).map((o) => o.label);
  if (sel.otherChosen && sel.otherText.trim()) parts.push(sel.otherText.trim());
  return parts.join(', ');
}

interface ResearchQuestionCardProps {
  conversationId: string;
  prompt: AskUserQuestionPrompt;
  answers: Record<string, string> | null;
  actionable: boolean;
}

export const ResearchQuestionCard = ({ conversationId, prompt, answers, actionable }: ResearchQuestionCardProps) => {
  const { flash } = useMessages();
  const [answerQuestion] = useMutation(AnswerResearchQuestionMutation);
  const [selections, setSelections] = useState<Record<number, Selection>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const answered = answers !== null;
  const expired = !answered && !actionable;

  const getSel = useCallback((i: number): Selection => selections[i] ?? emptySelection(), [selections]);

  const toggleOption = useCallback((qi: number, q: AskUserQuestionItem, label: string) => {
    setSelections((prev) => {
      const cur = prev[qi] ?? emptySelection();
      const labels = new Set(cur.labels);
      let { otherChosen } = cur;
      if (q.multiSelect) {
        if (labels.has(label)) labels.delete(label);
        else labels.add(label);
      } else {
        labels.clear();
        labels.add(label);
        otherChosen = false;
      }
      return { ...prev, [qi]: { ...cur, labels, otherChosen } };
    });
  }, []);

  const toggleOther = useCallback((qi: number, q: AskUserQuestionItem) => {
    setSelections((prev) => {
      const cur = prev[qi] ?? emptySelection();
      const otherChosen = !cur.otherChosen;
      const labels = q.multiSelect ? cur.labels : new Set<string>();
      return { ...prev, [qi]: { ...cur, otherChosen, labels } };
    });
  }, []);

  const setOtherText = useCallback((qi: number, text: string) => {
    setSelections((prev) => {
      const cur = prev[qi] ?? emptySelection();
      return { ...prev, [qi]: { ...cur, otherText: text, otherChosen: true } };
    });
  }, []);

  const allAnswered = useMemo(
    () => prompt.questions.every((q, i) => answerForQuestion(q, getSel(i)).length > 0),
    [prompt.questions, getSel],
  );

  const handleSubmit = useCallback(async () => {
    if (submitting || !allAnswered) return;
    const answerMap: Record<string, string> = {};
    prompt.questions.forEach((q, i) => { answerMap[q.question] = answerForQuestion(q, getSel(i)); });
    setSubmitting(true);
    try {
      const result = await answerQuestion({
        variables: { conversationId, toolUseId: prompt.toolUseId, answersJson: JSON.stringify(answerMap) },
      });
      const data = result.data?.answerResearchConversationQuestion;
      if (data?.expired) {
        setSubmitted(true);
        flash({ messageString: 'This question expired — reply normally to continue.', type: 'error' });
      } else if (data?.ok) {
        setSubmitted(true);
      } else {
        flash({ messageString: 'Could not submit the answer.', type: 'error' });
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[research] answer question failed', err);
      flash({ messageString: `Failed to submit answer: ${(err as Error).message}`, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  }, [submitting, allAnswered, prompt.questions, prompt.toolUseId, getSel, answerQuestion, conversationId, flash]);

  const interactive = actionable && !answered && !submitted;

  return (
    <div className="mx-0 my-2 rounded-[12px] border border-research-warm/14 bg-research-chat-surface px-3.5 pt-3 pb-3.5 font-research-sans [corner-shape:squircle]">
      <div className="mb-2.5 flex items-center gap-[7px]">
        <span className="font-research-mono text-[12px] text-primary-main select-none">?</span>
        <span className="font-research-mono text-[10.5px] tracking-[0.06em] text-research-warm/50 uppercase">Question{prompt.questions.length > 1 ? 's' : ''} for you</span>
      </div>

      {prompt.questions.map((q, qi) => {
        const sel = getSel(qi);
        const answeredValue = answers?.[q.question];
        return (
          <div key={qi} className="mb-3 last-of-type:mb-0">
            <div className="mb-2 text-[14px] leading-[1.45] text-primary">{q.question}</div>
            {answered ? (
              <div className={NOTE_CLASSES}>
                <span className="text-dim">{answeredValue ?? '—'}</span>
              </div>
            ) : (
              <div className="flex flex-col gap-[5px]">
                {q.options.map((opt) => {
                  const selected = sel.labels.has(opt.label);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={!interactive}
                      className={classNames(
                        OPTION_CLASSES,
                        selected ? OPTION_SELECTED_CLASSES : "border-research-warm/14 bg-research-input-background",
                        interactive ? "cursor-pointer hover:border-research-warm/30" : OPTION_DISABLED_CLASSES,
                      )}
                      onClick={() => toggleOption(qi, q, opt.label)}
                    >
                      <span className={OPTION_MARK_CLASSES}>
                        {selected ? (q.multiSelect ? '☑' : '●') : (q.multiSelect ? '☐' : '○')}
                      </span>
                      <span className="flex min-w-0 flex-col gap-px">
                        <span className="font-semibold">{opt.label}</span>
                        {opt.description ? <span className="text-[12px] text-dim">{opt.description}</span> : null}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={!interactive}
                  className={classNames(
                    OPTION_CLASSES,
                    sel.otherChosen ? OPTION_SELECTED_CLASSES : "border-research-warm/14 bg-research-input-background",
                    interactive ? "cursor-pointer hover:border-research-warm/30" : OPTION_DISABLED_CLASSES,
                  )}
                  onClick={() => toggleOther(qi, q)}
                >
                  <span className={OPTION_MARK_CLASSES}>
                    {sel.otherChosen ? (q.multiSelect ? '☑' : '●') : (q.multiSelect ? '☐' : '○')}
                  </span>
                  <span className="flex min-w-0 flex-col gap-px">
                    <span className="font-semibold">Other</span>
                  </span>
                </button>
                {sel.otherChosen && interactive ? (
                  <input
                    type="text"
                    className="mt-[5px] box-border w-full rounded-[8px] border border-research-warm/16 bg-research-input-background px-[9px] py-1.5 font-research-sans text-[13px] text-primary outline-none focus:border-primary-main"
                    placeholder="Type your answer…"
                    value={sel.otherText}
                    onChange={(e) => setOtherText(qi, e.target.value)}
                    autoFocus
                  />
                ) : null}
              </div>
            )}
          </div>
        );
      })}

      {!answered ? (
        <div className="mt-3 flex items-center gap-2.5">
          {expired ? (
            <span className={classNames(NOTE_CLASSES, "italic")}>
              This question expired — reply normally to continue.
            </span>
          ) : (
            <>
              <button
                type="button"
                className="cursor-pointer rounded-[8px] border-none bg-primary-main px-4 py-1.5 font-research-sans text-[13px] font-semibold text-always-white transition-opacity duration-120 ease-standard [corner-shape:squircle] hover:opacity-90 disabled:cursor-default disabled:opacity-45"
                disabled={!interactive || !allAnswered || submitting}
                onClick={handleSubmit}
              >
                {submitting ? 'Sending…' : 'Submit'}
              </button>
              {submitted ? <span className={NOTE_CLASSES}>Sent — continuing…</span> : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
};
