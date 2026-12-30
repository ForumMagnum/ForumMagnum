import React, { useState, ReactNode } from 'react';
import { RankedItemMetadata, FeedItemSourceType, FeedCommentMetaInfo, FeedPostMetaInfo } from './ultraFeedTypes';
import LWTooltip from '../common/LWTooltip';
import ForumIcon from '../common/ForumIcon';
import { PostScoreBreakdownContent, ThreadScoreBreakdownContent } from './ScoreBreakdownContent';
import { useUltraFeedContext } from './UltraFeedContextProvider';
import AlterBonusesDialog from './AlterBonusesDialog';

const ScoreBreakdownTooltip = ({ 
  children, 
  headerText, 
  constraints, 
  onAlterBonuses 
}: { 
  children: ReactNode;
  headerText?: string;
  constraints: string[];
  onAlterBonuses: () => void;
}) => {
  return (
    <div className="max-w-[400px] px-4 py-3">
      {headerText && (
        <div className="mb-3 text-[16px] text-primary italic">
          {headerText}
        </div>
      )}
      {children}
      {constraints.length > 0 && (
        <div className="mt-2 text-[12px] text-primary-main italic">
          {headerText ? 'Thread constraints' : 'Constraints'}: {constraints.join(', ')}
        </div>
      )}
      <button 
        className="mx-auto mt-3 block w-auto min-w-[120px] cursor-pointer rounded-[4px] border-none bg-primary-main px-3 py-1.5 font-sans text-[12px] font-medium text-grey-0 hover:bg-primary-dark"
        onClick={(e) => {
          e.stopPropagation();
          onAlterBonuses();
        }}
      >
        Alter Bonuses
      </button>
    </div>
  );
};

const UltraFeedScoreBreakdown = ({ metadata, sources, commentMetaInfo, postMetaInfo, children }: { 
  metadata: RankedItemMetadata;
  sources?: FeedItemSourceType[];
  commentMetaInfo?: FeedCommentMetaInfo;
  postMetaInfo?: FeedPostMetaInfo;
  children?: ReactNode;
}) => {
  const { showScoreBreakdown, setShowScoreBreakdown } = useUltraFeedContext();
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowScoreBreakdown(!showScoreBreakdown);
  };

  const isThreadBreakdown = metadata.rankedItemType === 'commentThread';
  
  const tooltipContent = isThreadBreakdown ? (
    <ScoreBreakdownTooltip
      constraints={metadata.selectionConstraints}
      onAlterBonuses={() => setDialogOpen(true)}
    >
      <ThreadScoreBreakdownContent 
        breakdown={metadata.scoreBreakdown} 
        sources={sources}
        metaInfo={commentMetaInfo}
      />
    </ScoreBreakdownTooltip>
  ) : (
    <ScoreBreakdownTooltip
      constraints={metadata.selectionConstraints}
      onAlterBonuses={() => setDialogOpen(true)}
    >
      <PostScoreBreakdownContent 
        breakdown={metadata.scoreBreakdown} 
        sources={sources} 
        metaInfo={postMetaInfo}
      />
    </ScoreBreakdownTooltip>
  );
  
  return (
    <span className="inline-flex items-center">
      <LWTooltip 
        title={tooltipContent} 
        placement="top"
        popperClassName="rounded-sm bg-paper shadow-lw-card"
        clickable={true}
      >
        {children ?? (
          <span>
            {showScoreBreakdown && (
              <span className="mr-1 ml-2 text-[14px] font-medium text-secondary">
                {metadata.scoreBreakdown.total.toFixed(2)}
              </span>
            )}
            <ForumIcon icon="Insights" className="relative bottom-px ml-2 cursor-pointer align-middle text-grey-400 [--icon-size:18px]" onClick={handleClick} />
          </span>
        )}
      </LWTooltip>
      <AlterBonusesDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        // Override z-index for dialog that opens from inside tooltip to be higher than tooltip
        className="z-[calc(--theme(--z-index-lw-popper-tooltip)+1)]!"
      />
    </span>
  );
};

export default UltraFeedScoreBreakdown;
