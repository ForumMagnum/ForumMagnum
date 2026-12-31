"use client";
import React, { useState, useCallback } from 'react';
import { PANGRAM_AUTOREJECT_THRESHOLD } from '@/lib/collections/automatedContentEvaluations/constants';
import LWDialog from '@/components/common/LWDialog';
import { DialogContent } from '@/components/widgets/DialogContent';
import { highlightHtmlWithPangramWindowScores } from './helpers';
import PangramAnnotatedText from './PangramAnnotatedText';
import TabButton from '@/components/common/TabButton';
import { useMutation } from '@apollo/client/react';
import { gql } from '@/lib/generated/gql-codegen';
import { getPangramConfidenceBreakdown } from '@/lib/collections/automatedContentEvaluations/pangramConfidence';
import { useMessages } from '@/components/common/withMessages';

const RUN_CHECK_CONTAINER_CLASSES = "flex flex-col items-center gap-4 p-6";
const DESCRIPTION_CLASSES = "max-w-[400px] text-center text-dim";

const RUN_LLM_CHECK_MUTATION = gql(`
  mutation RunLlmCheckForDocument($documentId: String!, $collectionName: ContentCollectionName!) {
    runLlmCheckForDocument(documentId: $documentId, collectionName: $collectionName) {
      ...AutomatedContentEvaluationsFragment
    }
  }
`);

type LLMScoreDialogTab = 'formatted' | 'annotated';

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
  const { flash } = useMessages();
  const [aceData, setAceData] = useState<AutomatedContentEvaluationsFragment | null>(automatedContentEvaluations);
  const [selectedTab, setSelectedTab] = useState<LLMScoreDialogTab>('formatted');
  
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

  const handleRunCheck = useCallback(() => {
    if (!documentId) return;
    void runLlmCheck({ variables: { documentId, collectionName: contentType === 'Post' ? 'Posts' : 'Comments' } });
  }, [runLlmCheck, documentId, contentType]);
  
  const canRunCheck = !!documentId;

  const apiVersion = aceData?.pangramApiVersion;
  const hasFractionScores = typeof aceData?.pangramFractionAi === 'number';
  const score = aceData?.pangramScore;
  const maxScore = aceData?.pangramMaxScore;
  const windows = aceData?.pangramWindowScores ?? [];
  const confidenceBreakdown = getPangramConfidenceBreakdown(windows);
  
  const highlightedHtml = aceData && selectedTab === 'formatted'
    ? highlightHtmlWithPangramWindowScores(contentHtml, windows)
    : '';

  return (
    <LWDialog open={true} onClose={onClose}>
      <DialogContent>
        {aceData ? (
          <div
            // Constrain images to prevent horizontal scrolling
            className="[&_img]:h-auto [&_img]:max-w-full"
          >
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
            {confidenceBreakdown && (
              <p>
                AI-involved score by confidence: High {confidenceBreakdown.high.toFixed(2)},
                {' '}Medium {confidenceBreakdown.medium.toFixed(2)},
                {' '}Low {confidenceBreakdown.low.toFixed(2)}
                {' '}(auto-rejects when High is above {PANGRAM_AUTOREJECT_THRESHOLD})
              </p>
            )}
            {aceData.pangramPrediction && (
              <p>Prediction: <strong>{aceData.pangramPrediction}</strong></p>
            )}
            {windows.length > 0 && <div className="flex gap-2">
              <TabButton
                label="Formatted"
                isActive={selectedTab === 'formatted'}
                onClick={() => setSelectedTab('formatted')}
              />
              <TabButton
                label="As annotated"
                isActive={selectedTab === 'annotated'}
                onClick={() => setSelectedTab('annotated')}
              />
            </div>}
            {selectedTab === 'formatted' && <>
              <p>{contentType} with highlighted windows (windows that can't be matched to the formatted text are missing):</p>
              <div dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
            </>}
            {selectedTab === 'annotated' && <>
              <p>Text as analyzed by Pangram, with all windows highlighted:</p>
              <PangramAnnotatedText windows={windows} />
            </>}
          </div>
        ) : canRunCheck ? (
          <div className={RUN_CHECK_CONTAINER_CLASSES}>
            <p className={DESCRIPTION_CLASSES}>
              No LLM evaluation exists for this {contentType.toLowerCase()}. 
              Run the check to analyze the content for potential AI-generated text.
            </p>
            <button
              className="cursor-pointer rounded-none border-none bg-primary-main px-6 py-3 text-[16px] font-medium text-primary-contrast-text transition-[background-color] duration-200 hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleRunCheck}
              disabled={isRunning}
            >
              {isRunning ? 'Running LLM Check...' : 'Run LLM Check'}
            </button>
          </div>
        ) : (
          <div className={RUN_CHECK_CONTAINER_CLASSES}>
            <p className={DESCRIPTION_CLASSES}>
              No LLM evaluation exists for this {contentType.toLowerCase()}.
            </p>
          </div>
        )}
      </DialogContent>
    </LWDialog>
  );
}

export default LLMScoreDialog;
