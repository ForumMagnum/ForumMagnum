import React, { useCallback } from 'react';
import HoverOver from '@/components/common/HoverOver';
import { useDialog } from '@/components/common/withDialog';
import LLMScoreDialog from '../LLMScoreDialog';
import classNames from 'classnames';
import { getPangramConfidenceBreakdown } from '@/lib/collections/automatedContentEvaluations/pangramConfidence';

const LLMScoreBadge = ({
  documentId,
  automatedContentEvaluations,
  contentHtml,
  contentType,
  showWhenEmpty = false,
  stopPropagation = false,
  onLlmCheckComplete,
  className,
}: {
  documentId: string;
  automatedContentEvaluations: AutomatedContentEvaluationsFragment | null | undefined;
  contentHtml: string;
  contentType: 'Post' | 'Comment';
  showWhenEmpty?: boolean;
  stopPropagation?: boolean;
  onLlmCheckComplete?: () => void;
  className?: string;
}) => {
  const { openDialog } = useDialog();

  const apiVersion = automatedContentEvaluations?.pangramApiVersion;
  const hasFractionScores = typeof automatedContentEvaluations?.pangramFractionAi === 'number';
  const score = automatedContentEvaluations?.pangramScore;
  const maxScore = automatedContentEvaluations?.pangramMaxScore;
  const confidenceBreakdown = getPangramConfidenceBreakdown(automatedContentEvaluations?.pangramWindowScores);
  const hasScore = typeof score === 'number';

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (stopPropagation) e.stopPropagation();
    openDialog({
      name: 'LLMScoreDialog',
      contents: ({ onClose }) => (
        <LLMScoreDialog
          onClose={onClose}
          documentId={documentId}
          automatedContentEvaluations={automatedContentEvaluations ?? null}
          contentHtml={contentHtml}
          contentType={contentType}
          onLlmCheckComplete={onLlmCheckComplete}
        />
      ),
    });
  }, [automatedContentEvaluations, documentId, contentHtml, contentType, stopPropagation, onLlmCheckComplete, openDialog]);

  if (!hasScore && !showWhenEmpty) return null;
  const formattedScore = hasScore ? score.toFixed(2) : '—';
  const leadingZero = formattedScore.startsWith('0.');

  return (
    <HoverOver
      title={hasScore
        ? hasFractionScores
          ? (
            <div>
              Model: {apiVersion}, AI-involved: {score.toFixed(2)}, AI-written: {automatedContentEvaluations.pangramFractionAi?.toFixed(2) ?? 'N/A'},
              {' '}AI-assisted: {automatedContentEvaluations.pangramFractionAiAssisted?.toFixed(2) ?? 'N/A'},
              {' '}Max window: {maxScore?.toFixed(2) ?? 'N/A'}
              {confidenceBreakdown && <div>
                AI-involved by confidence: High {confidenceBreakdown.high.toFixed(2)},
                {' '}Medium {confidenceBreakdown.medium.toFixed(2)},
                {' '}Low {confidenceBreakdown.low.toFixed(2)}
              </div>}
            </div>
          )
          : <div>Average: {score.toFixed(2)}, Max: {maxScore?.toFixed(2) ?? 'N/A'}</div>
        : <div>No LLM evaluation — click to run check</div>}
    >
      <span className={classNames(
        "LLMScoreBadge-badge shrink-0 cursor-pointer rounded-sm bg-grey-200 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-grey-700 transition-[background-color] duration-100 hover:bg-grey-300",
        className,
      )} onClick={handleClick}>
        <span className="LLMScoreBadge-prefix">LLM: {leadingZero ? '0' : ''}</span>
        {leadingZero ? formattedScore.slice(1) : formattedScore}
        {hasScore && score > 0 && confidenceBreakdown && <span className="ml-1 border-l border-grey-alpha/20 pl-1 text-grey-600">
          {confidenceBreakdown.high.toFixed(2)} high
        </span>}
      </span>
    </HoverOver>
  );
};

export default LLMScoreBadge;
