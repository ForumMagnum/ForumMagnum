import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { hasRejectedContentSectionSetting } from '../../lib/instanceSettings';
import RejectContentButton from './RejectContentButton';
import RejectedReasonDisplay from './RejectedReasonDisplay';
import { useDialog } from '../common/withDialog';
import { DialogContent } from '../widgets/DialogContent';
import LWDialog from '../common/LWDialog';
import { highlightHtmlWithLlmDetectionScores } from './helpers';
import { RejectContentParams } from '../hooks/useRejectContent';

export const RejectedContentControls = ({ contentWrapper }: {
  contentWrapper: RejectContentParams
}) => {
  const { forumType } = useForumType();
  const { collectionName, document } = contentWrapper;

  const { openDialog } = useDialog();

  // Gate the visibility based on forum settings
  if (collectionName === 'Posts' && !hasRejectedContentSectionSetting.get(forumType)) return null;

  const automatedContentEvaluations = 'automatedContentEvaluations' in document ? document.automatedContentEvaluations : null;

  function handleLLMScoreClick() {
    if (!automatedContentEvaluations) return;
    const highlightedHtml = highlightHtmlWithLlmDetectionScores(
      document.contents?.html || '',
      automatedContentEvaluations.sentenceScores || []
    );

    openDialog({
      name: 'LLMScoreDialog',
      contents: ({ onClose }) => (
        <LWDialog open={true} onClose={onClose}>
          <DialogContent>
            <div>
              <p>LLM Score: {automatedContentEvaluations.score}</p>
              <p>Post with highlighted sentences:</p>
              <div dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
            </div>
          </DialogContent>
        </LWDialog>
      ),
    });
  }

  function handleAiJudgementClick() {
    if (!automatedContentEvaluations) return;
    openDialog({
      name: 'AiJudgementDialog',
      contents: ({ onClose }) => (
        <LWDialog open={true} onClose={onClose}>
          <DialogContent>
            <p><strong>AI Choice:</strong> {automatedContentEvaluations.aiChoice}</p>
            <p><strong>AI Reasoning:</strong></p>
            <pre className="text-[0.9em] text-pretty">{automatedContentEvaluations.aiReasoning}</pre>
            <p><strong>AI CoT:</strong></p>
            <pre className="text-[0.9em] text-pretty">{automatedContentEvaluations.aiCoT}</pre>
          </DialogContent>
        </LWDialog>
      ),
    });
  }

  const score = automatedContentEvaluations?.score;
  const aiChoice = automatedContentEvaluations?.aiChoice;

  return (
    <span className="flex items-center justify-end gap-2 rounded-[4px] p-2.5">
      <div className="flex flex-col items-start justify-start">
        {document.rejected && <RejectedReasonDisplay reason={document.rejectedReason} />}
        {automatedContentEvaluations && (
          <div className="flex items-center gap-2">
            {typeof score === 'number' && <span className="cursor-pointer" onClick={handleLLMScoreClick}>
              <strong>LLM Score:</strong> {score.toFixed(2)}
            </span>
            }
            {aiChoice && <span className="cursor-pointer" onClick={handleAiJudgementClick}>
              <strong>AI notes:</strong> {aiChoice}
            </span>
            }
          </div>
        )}
      </div>
      <RejectContentButton contentWrapper={contentWrapper} />
    </span>
  );
};
