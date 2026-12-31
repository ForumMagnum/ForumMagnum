import React from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import ArrowBackIcon from '@/lib/vendor/@material-ui/icons/src/ArrowBack';
import ArrowForwardIcon from '@/lib/vendor/@material-ui/icons/src/ArrowForward';
import EditOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/EditOutlined';
import FullscreenIcon from '@/lib/vendor/@material-ui/icons/src/Fullscreen';
import PersonIcon from '@/lib/vendor/@material-ui/icons/src/Person';
import HomeIcon from '@/lib/vendor/@material-ui/icons/src/Home';
import ClearIcon from '@/lib/vendor/@material-ui/icons/src/Clear';
import VisibilityOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/VisibilityOutlined';
import classNames from 'classnames';
import PostsPageWrapper from '@/components/posts/PostsPage/PostsPageWrapper';
import KeystrokeDisplay from './KeystrokeDisplay';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import type { InboxAction } from './inboxReducer';
import { usePostReviewActions } from './usePostReviewActions';
import ModeratorCoreTagsChecklist from './ModeratorCoreTagsChecklist';
import LLMScoreBadge from './LLMScoreBadge';
import { EMPTY_PANEL_CLASSES, TOOLBAR_BUTTON_CLASSES, TOOLBAR_BUTTON_ICON_CLASSES } from './supermodClasses';

const ROOT_CLASSES = "flex h-full flex-col overflow-hidden";
const ICON_BUTTON_CLASSES = "grid size-11 cursor-pointer place-items-center bg-transparent text-grey-700 hover:bg-grey-200";

const FULLSCREEN_TAGS_CLASSES = classNames(
  "mr-14 ml-1.5 flex min-h-11 items-center overflow-x-auto @min-[240px]:@max-[450px]:mr-[84px] @min-[240px]:@max-[395px]:mr-[140px]",
  "[&_.KeystrokeDisplay-root]:h-auto [&_.KeystrokeDisplay-root]:min-w-0 [&_.KeystrokeDisplay-root]:border-none [&_.KeystrokeDisplay-root]:bg-transparent [&_.KeystrokeDisplay-root]:text-[9px]",
  "@max-[610px]:[&_:is(.TagsChecklist-tag,.TagsChecklist-selectedTag)]:py-2",
);
const FULLSCREEN_BUTTON_ROW_CLASSES = classNames(
  "-order-1 flex gap-1 @max-[610px]:gap-0.5 @max-[345px]:gap-0",
  "[&_.KeystrokeDisplay-root]:h-[15px] [&_.KeystrokeDisplay-root]:min-w-[15px] [&_.KeystrokeDisplay-root]:leading-none",
);
const FULLSCREEN_BUTTON_CLASSES = "flex min-w-auto items-center gap-0.5 text-[12px] @max-[610px]:min-h-10 @max-[400px]:text-[11px]";
const FULLSCREEN_PRIMARY_BUTTON_CLASSES = classNames(
  FULLSCREEN_BUTTON_CLASSES,
  "mr-1 px-[15px] py-[7px] @max-[610px]:px-2.5 @max-[610px]:py-1.5 @max-[400px]:px-[9px] @max-[345px]:mr-0.5 @max-[345px]:px-1.5",
);
const FULLSCREEN_SECONDARY_BUTTON_CLASSES = classNames(
  FULLSCREEN_BUTTON_CLASSES,
  "px-2.5 py-[5px] @max-[610px]:px-1.5 @max-[610px]:py-1 @max-[400px]:px-1",
);

const displayPredictionPercent = (prediction: FrontpageClassification): number => {
  const confidence = prediction.isFrontpage
    ? prediction.probability
    : 1 - prediction.probability;
  return Math.round(confidence * 100);
};

const ModerationPostSidebar = ({
  post,
  fullscreen,
  postsRemaining,
  onNextPost,
  onPrevPost,
  onToggleFullscreen,
  currentUser,
  dispatch,
}: {
  post: SunshinePostsList | null;
  fullscreen: boolean;
  postsRemaining: number;
  onNextPost: () => void;
  onPrevPost: () => void;
  onToggleFullscreen?: () => void;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const { markAsPersonal, markAsFrontpage, moveToDraft, flagUser, isUserAlreadyFlagged } =
    usePostReviewActions(post, currentUser, dispatch);

  if (!post) {
    return (
      <div className={ROOT_CLASSES}>
        <div className={EMPTY_PANEL_CLASSES}>
          Select a post to review
        </div>
      </div>
    );
  }

  const toggleLabel = fullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
  const prediction = post.frontpageClassification;
  const predictionName = prediction?.isFrontpage ? 'Frontpage' : 'Personal';
  const confidence = prediction && `${displayPredictionPercent(prediction)}%`;
  const DraftIcon = fullscreen ? EditOutlinedIcon : ClearIcon;
  const primaryButton = fullscreen ? FULLSCREEN_PRIMARY_BUTTON_CLASSES : TOOLBAR_BUTTON_CLASSES;
  const primaryIcon = fullscreen ? "hidden" : TOOLBAR_BUTTON_ICON_CLASSES;
  const secondaryButton = fullscreen ? FULLSCREEN_SECONDARY_BUTTON_CLASSES : TOOLBAR_BUTTON_CLASSES;
  const secondaryIcon = fullscreen ? "hidden w-[18px] text-grey-500 @max-[480px]:block" : TOOLBAR_BUTTON_ICON_CLASSES;
  const secondaryLabel = fullscreen ? "@max-[480px]:hidden" : undefined;
  const isFrontpaged = !!post.frontpageDate;

  return (
    <div className={ROOT_CLASSES}>
      <ConcurrentModeratorChangeIndicator documentId={post._id} variant="banner" />
      <div className={classNames(
        "relative shrink-0 border-b border-grey-alpha/20 bg-paper",
        fullscreen
          ? "@container [&_.KeystrokeDisplay-root]:ml-[3px] [&_.KeystrokeDisplay-root]:px-0 @max-[610px]:[&_.KeystrokeDisplay-root]:hidden"
          : "p-4",
      )}>
        {onToggleFullscreen && (
          <button type="button" title={toggleLabel} aria-label={toggleLabel} className={classNames("absolute right-3 grid size-11 cursor-pointer place-items-center bg-transparent text-grey-500 hover:bg-grey-200", fullscreen ? "top-0" : "top-0.5")} onClick={onToggleFullscreen}>
            {fullscreen ? <ClearIcon /> : <FullscreenIcon />}
          </button>
        )}
        <div className={fullscreen ? FULLSCREEN_TAGS_CLASSES : classNames("mb-3 min-h-16", !!onToggleFullscreen && "mr-10")}>
          <ModeratorCoreTagsChecklist compact={fullscreen} post={post} dispatch={dispatch} />
        </div>

        <div className={fullscreen
          ? "ml-1.5 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap *:shrink-0 @max-[610px]:gap-0.5"
          : "contents"
        }>
          {prediction && (
            <div
              className={classNames(
                "inline-block rounded-[4px] font-medium",
                fullscreen
                  ? "px-[5px] py-[3px] text-[11px] @min-[240px]:@max-[395px]:absolute @min-[240px]:@max-[395px]:top-3 @min-[240px]:@max-[395px]:right-[84px]"
                  : "mb-3 px-2.5 py-1 text-[0.85em]",
                prediction.isFrontpage ? "bg-primary-light text-primary-contrast-text" : "bg-grey-300 text-grey-800",
              )}
            >
              {fullscreen ? (
                <span title={predictionName}>{prediction.isFrontpage ? 'FP' : 'P'} {confidence}</span>
              ) : (
                <>
                  Predicted: {predictionName}
                  <span className="ml-1 opacity-90">({confidence})</span>
                </>
              )}
            </div>
          )}

          <LLMScoreBadge
            documentId={post._id}
            automatedContentEvaluations={post.automatedContentEvaluations}
            contentHtml={post.contents?.html ?? ''}
            contentType="Post"
            showWhenEmpty
            className={fullscreen
              ? "inline-flex h-[15px] min-w-[15px] items-center justify-center p-0! text-[10px]! leading-none @min-[240px]:@max-[450px]:absolute @min-[240px]:@max-[450px]:top-[15px] @min-[240px]:@max-[450px]:right-[58px]"
              : "mb-3 inline-block rounded-[4px]! px-2.5 py-1 text-[0.85em]!"
            }
          />

          <div className={fullscreen ? FULLSCREEN_BUTTON_ROW_CLASSES : "flex flex-wrap gap-2"}>
            <Button
              onClick={markAsPersonal}
              className={classNames(primaryButton, !isFrontpaged && "bg-grey-300 hover:bg-grey-400")}
            >
              <PersonIcon className={primaryIcon} />
              Personal
              <KeystrokeDisplay keystroke="P" withMargin />
            </Button>
            {post.submitToFrontpage && (
              <Button
                onClick={markAsFrontpage}
                className={classNames(primaryButton, isFrontpaged && "bg-grey-300 hover:bg-grey-400")}
              >
                <HomeIcon className={primaryIcon} />
                Frontpage
                <KeystrokeDisplay keystroke="F" withMargin />
              </Button>
            )}
            <Button onClick={moveToDraft} aria-label="Draft" title="Move to drafts" className={secondaryButton}>
              <DraftIcon className={secondaryIcon} />
              <span className={secondaryLabel}>Draft</span>
              <KeystrokeDisplay keystroke="D" withMargin />
            </Button>
            <Button
              onClick={flagUser}
              aria-label="Flag User"
              title="Flag User"
              disabled={isUserAlreadyFlagged}
              className={secondaryButton}
            >
              <VisibilityOutlinedIcon className={secondaryIcon} />
              <span className={secondaryLabel}>Flag User</span>
              <KeystrokeDisplay keystroke="U" withMargin />
            </Button>
          </div>
          {fullscreen && (
            <div className="ml-auto flex">
              <button type="button" className={ICON_BUTTON_CLASSES} aria-label="Previous post" onClick={onPrevPost}>
                <ArrowBackIcon />
              </button>
              <span className="min-w-[2ch] self-center text-center text-[11px] text-grey-500 tabular-nums" aria-label={`${postsRemaining} posts remaining`}>{postsRemaining}</span>
              <button type="button" className={ICON_BUTTON_CLASSES} aria-label="Next post" onClick={onNextPost}>
                <ArrowForwardIcon />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className={classNames(
        "flex-1 overflow-auto pt-12",
        fullscreen ? "bg-paper px-4" : "bg-page-active-area-background",
      )} key={post._id}>
        {/* Paging through posts to moderate them is not reading them: don't mark them read for the moderator. */}
        <PostsPageWrapper documentId={post._id} sequenceId={null} embedded recordView={false} />
      </div>
    </div>
  );
};

export default ModerationPostSidebar;
