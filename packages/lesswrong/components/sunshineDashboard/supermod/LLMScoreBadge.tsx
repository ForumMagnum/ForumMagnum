import React, { useCallback } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import HoverOver from '@/components/common/HoverOver';
import { useDialog } from '@/components/common/withDialog';
import LLMScoreDialog from '../LLMScoreDialog';
import classNames from 'classnames';
import { getPangramConfidenceBreakdown } from '@/lib/collections/automatedContentEvaluations/pangramConfidence';

const styles = defineStyles('LLMScoreBadge', (theme: ThemeType) => ({
  prefix: {},
  confidence: {
    marginLeft: 4,
    paddingLeft: 4,
    borderLeft: theme.palette.border.normal,
    color: theme.palette.grey[600],
  },
  badge: {
    fontSize: 11,
    padding: '2px 6px',
    borderRadius: 3,
    cursor: 'pointer',
    transition: 'background-color 0.1s ease',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    backgroundColor: theme.palette.grey[200],
    color: theme.palette.grey[700],
    flexShrink: 0,
    '&:hover': {
      backgroundColor: theme.palette.grey[300],
    },
  },
  zeroScore: {
    backgroundColor: theme.palette.background.primaryTranslucent,
    '&:hover': {
      backgroundColor: theme.palette.background.primaryTranslucentHeavy,
    },
  },
  nonzeroScore: {
    backgroundColor: theme.palette.error.main,
    color: theme.palette.text.alwaysWhite,
    '&:hover': {
      backgroundColor: theme.palette.error.dark,
    },
    '& $confidence': {
      color: 'inherit',
      borderLeftColor: 'currentColor',
    },
  },
}));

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
  const classes = useStyles(styles);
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
  const displaysAsZero = hasScore && Number(formattedScore) === 0;
  const displaysAsNonzero = hasScore && !displaysAsZero;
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
      <span
        className={classNames(classes.badge, className, {
          [classes.zeroScore]: displaysAsZero,
          [classes.nonzeroScore]: displaysAsNonzero,
        })}
        onClick={handleClick}
      >
        <span className={classes.prefix}>LLM: {leadingZero ? '0' : ''}</span>
        {leadingZero ? formattedScore.slice(1) : formattedScore}
        {hasScore && score > 0 && confidenceBreakdown && <span className={classes.confidence}>
          {confidenceBreakdown.high.toFixed(2)} high
        </span>}
      </span>
    </HoverOver>
  );
};

export default LLMScoreBadge;
