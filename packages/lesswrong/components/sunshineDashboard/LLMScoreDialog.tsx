"use client";
import React, { useState, useCallback } from 'react';
import LWDialog from '@/components/common/LWDialog';
import { DialogContent } from '@/components/widgets/DialogContent';
import { formatGptZeroPrediction, highlightHtmlWithPangramWindowScores } from './helpers';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useMessages } from '@/components/common/withMessages';

const styles = defineStyles('LLMScoreDialog', (theme: ThemeType) => ({
  secondOpinion: {
    borderTop: theme.palette.greyBorder('1px', 0.15),
    borderBottom: theme.palette.greyBorder('1px', 0.15),
    padding: '12px 0',
  },
  detail: {
    fontSize: 14,
    color: theme.palette.text.dim,
    marginTop: 4,
  },
  contentContainer: {
    // Constrain images to prevent horizontal scrolling
    '& img': {
      maxWidth: '100%',
      height: 'auto',
    },
  },
  runCheckContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    padding: 24,
  },
  runCheckButton: {
    padding: '12px 24px',
    fontSize: 16,
    fontWeight: 500,
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    border: 'none',
    borderRadius: theme.borderRadius.default,
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.primary.dark,
    },
    '&:disabled': {
      opacity: 0.6,
      cursor: 'not-allowed',
    },
  },
  description: {
    color: theme.palette.text.dim,
    textAlign: 'center',
    maxWidth: 400,
  },
}));

const RUN_LLM_CHECK_MUTATION = gql(`
  mutation RunLlmCheckForDocument($documentId: String!, $collectionName: ContentCollectionName!) {
    runLlmCheckForDocument(documentId: $documentId, collectionName: $collectionName) {
      ...AutomatedContentEvaluationsFragment
    }
  }
`);

const RUN_GPT_ZERO_CHECK_MUTATION = gql(`
  mutation RunGptZeroCheck($evaluationId: String!) {
    runGptZeroCheck(evaluationId: $evaluationId) {
      ...AutomatedContentEvaluationsFragment
    }
  }
`);

type LLMScoreDialogProps = {
  onClose: () => void;
  /** Required when automatedContentEvaluations is null, to allow running the check */
  documentId: string;
  automatedContentEvaluations: null;
  contentHtml: string;
  contentType: 'Post' | 'Comment';
  onLlmCheckComplete?: () => void;
} | {
  onClose: () => void;
  documentId?: string;
  automatedContentEvaluations: AutomatedContentEvaluationsFragment;
  contentHtml: string;
  contentType: 'Post' | 'Comment';
  onLlmCheckComplete?: () => void;
};

function LLMScoreDialog({
  onClose,
  documentId,
  automatedContentEvaluations,
  contentHtml,
  contentType,
  onLlmCheckComplete,
}: LLMScoreDialogProps) {
  const classes = useStyles(styles);
  const { flash } = useMessages();
  const [aceData, setAceData] = useState<AutomatedContentEvaluationsFragment | null>(automatedContentEvaluations);
  
  const [runLlmCheck, { loading: isRunning }] = useMutation(RUN_LLM_CHECK_MUTATION, {
    onCompleted: (data) => {
      const result = data.runLlmCheckForDocument;
      setAceData(result);
      onLlmCheckComplete?.();
    },
    onError: (error) => {
      flash({ messageString: `Error running LLM check: ${error.message}` });
    },
  });

  const [runGptZeroCheck, { loading: checkingGptZero, error: gptZeroError }] = useMutation(RUN_GPT_ZERO_CHECK_MUTATION, {
    onCompleted: ({ runGptZeroCheck }) => {
      setAceData(runGptZeroCheck);
      onLlmCheckComplete?.();
    },
  });

  const handleRunCheck = useCallback(() => {
    if (!documentId) return;
    void runLlmCheck({ variables: { documentId, collectionName: contentType === 'Post' ? 'Posts' : 'Comments' } });
  }, [runLlmCheck, documentId, contentType]);
  
  const canRunCheck = !!documentId;

  const apiVersion = aceData?.pangramApiVersion;
  const hasFractionScores = apiVersion === 'v3' || apiVersion === 'pangram-4';
  const score = aceData?.pangramScore;
  const maxScore = aceData?.pangramMaxScore;
  
  const highlightedHtml = aceData 
    ? highlightHtmlWithPangramWindowScores(contentHtml, aceData.pangramWindowScores ?? [])
    : '';

  return (
    <LWDialog open={true} onClose={onClose}>
      <DialogContent>
        {aceData ? (
          <div className={classes.contentContainer}>
            {apiVersion && <p>Model: {apiVersion}</p>}
            {hasFractionScores ? (
              <p>
                LLM AI-involved score: {score?.toFixed(2) ?? 'N/A'}
                {' '}(AI-written: {aceData.pangramFractionAi?.toFixed(2) ?? 'N/A'},
                {' '}AI-assisted: {aceData.pangramFractionAiAssisted?.toFixed(2) ?? 'N/A'},
                {' '}human: {aceData.pangramFractionHuman?.toFixed(2) ?? 'N/A'}),
                {' '}Max window: {maxScore?.toFixed(2) ?? 'N/A'}
              </p>
            ) : (
              <p>LLM Score Average: {score?.toFixed(2) ?? 'N/A'}, Max: {maxScore?.toFixed(2) ?? 'N/A'}</p>
            )}
            {aceData.pangramPrediction && (
              <p>Prediction: <strong>{aceData.pangramPrediction}</strong></p>
            )}
            {score != null && <div className={classes.secondOpinion} aria-live="polite">
              {aceData.gptZeroPrediction ? (
                <>
                  <strong>GPTZero</strong> · {formatGptZeroPrediction(aceData.gptZeroPrediction)}
                  {' '}({aceData.gptZeroModelVersion})
                  <div className={classes.detail}>
                    Class probabilities · Human {aceData.gptZeroHumanProbability?.toFixed(2)}
                    {' · '}Mixed {aceData.gptZeroMixedProbability?.toFixed(2)}
                    {' · '}AI {aceData.gptZeroAiProbability?.toFixed(2)}
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className={classes.runCheckButton}
                  disabled={checkingGptZero}
                  onClick={() => void runGptZeroCheck({ variables: { evaluationId: aceData._id } })}
                >
                  {checkingGptZero ? 'Checking with GPTZero…' : 'Get GPTZero second opinion'}
                </button>
              )}
              <div className={classes.detail}>
                GPTZero checks the same revision as Pangram and doesn’t affect automatic rejection.
              </div>
              {gptZeroError && <p role="alert">{gptZeroError.message}</p>}
            </div>}
            <p>{contentType} with highlighted windows:</p>
            <div dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
          </div>
        ) : canRunCheck ? (
          <div className={classes.runCheckContainer}>
            <p className={classes.description}>
              No LLM evaluation exists for this {contentType.toLowerCase()}. 
              Run the check to analyze the content for potential AI-generated text.
            </p>
            <button
              className={classes.runCheckButton}
              onClick={handleRunCheck}
              disabled={isRunning}
            >
              {isRunning ? 'Running LLM Check...' : 'Run LLM Check'}
            </button>
          </div>
        ) : (
          <div className={classes.runCheckContainer}>
            <p className={classes.description}>
              No LLM evaluation exists for this {contentType.toLowerCase()}.
            </p>
          </div>
        )}
      </DialogContent>
    </LWDialog>
  );
}

export default LLMScoreDialog;
