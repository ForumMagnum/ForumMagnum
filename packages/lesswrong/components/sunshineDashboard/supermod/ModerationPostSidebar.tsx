import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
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

const checklistSelectedTagClass = "TagsChecklist-selectedTag";
const checklistTagClass = "TagsChecklist-tag";
const keystrokeDisplayRootClass = "KeystrokeDisplay-root";

const styles = defineStyles('ModerationPostSidebar', (theme: ThemeType) => ({
  fullscreenToolbar: {
    containerType: 'inline-size',
    padding: 0,
    '& .ModerationPostSidebar-fullscreenButton': { top: 0 },
    '& .ModerationPostSidebar-tagsSection': {
      display: 'flex',
      alignItems: 'center',
      margin: '0 56px 0 6px',
      minHeight: 44,
      overflowX: 'auto',
    },
    '& .ModerationPostSidebar-reviewRow': {
      marginLeft: 6,
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      whiteSpace: 'nowrap',
      overflowX: 'auto',
      '& > *': { flexShrink: 0 },
    },
    '& .ModerationPostSidebar-buttonRow': { order: -1, flexWrap: 'nowrap', gap: 4 },
    '& .ModerationPostSidebar-button': { padding: '5px 10px', minHeight: 36, gap: 2, fontSize: 12 },
    '& .ModerationPostSidebar-primaryButton': { padding: '7px 15px', marginRight: 4 },
    '& .ModerationPostSidebar-buttonIcon': { display: 'none' },
    '& .ModerationPostSidebar-predictionFrontpage, & .ModerationPostSidebar-predictionPersonal': { margin: 0, padding: '3px 5px', fontSize: 11 },
    [`& .ModerationPostSidebar-llmScoreBadge, & .ModerationPostSidebar-buttonRow .${keystrokeDisplayRootClass}`]: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 15,
      height: 15,
      fontSize: '10px !important',
      lineHeight: 1,
      padding: 0,
      margin: 0,
      borderRadius: '3px !important',
    },
    [`& .ModerationPostSidebar-buttonRow .${keystrokeDisplayRootClass}`]: { marginLeft: 3 },
    [`& .ModerationPostSidebar-tagsSection .${keystrokeDisplayRootClass}`]: {
      minWidth: 0, marginLeft: 3, fontSize: 9, background: 'none', border: 'none', padding: 0, height: 'auto',
    },
    '@container (width < 610px)': {
      '& .ModerationPostSidebar-reviewRow, & .ModerationPostSidebar-buttonRow': { gap: 2 },
      '& .ModerationPostSidebar-button': { padding: '4px 6px', minHeight: 40 },
      '& .ModerationPostSidebar-primaryButton': { padding: '6px 10px' },
      [`& .${keystrokeDisplayRootClass}, & .ModerationPostSidebar-buttonRow .${keystrokeDisplayRootClass}`]: { display: 'none' },
      [`& .ModerationPostSidebar-tagsSection .${checklistTagClass}, & .ModerationPostSidebar-tagsSection .${checklistSelectedTagClass}`]: { padding: '8px 5px', fontSize: 12 },
    },
    '@container (width < 480px)': {
      '& .ModerationPostSidebar-secondaryLabel': { display: 'none' },
      '& .ModerationPostSidebar-secondaryIcon': { display: 'block', width: 18, margin: 0, color: theme.palette.grey[500] },
    },
    '@container (240px <= width < 450px)': {
      '& .ModerationPostSidebar-tagsSection': { marginRight: 84 },
      '& .ModerationPostSidebar-llmScoreBadge': { position: 'absolute', top: 15, right: 58 },
    },
    '@container (width < 400px)': {
      '& .ModerationPostSidebar-button': { padding: '4px', fontSize: 11 },
      '& .ModerationPostSidebar-primaryButton': { padding: '6px 9px' },
    },
    '@container (240px <= width < 395px)': {
      '& .ModerationPostSidebar-tagsSection': { marginRight: 140 },
      '& .ModerationPostSidebar-predictionFrontpage, & .ModerationPostSidebar-predictionPersonal': { position: 'absolute', top: 12, right: 84 },
    },
    '@container (width < 345px)': {
      '& .ModerationPostSidebar-primaryButton': { padding: '6px', marginRight: 2 },
      '& .ModerationPostSidebar-buttonRow': { gap: 0 },
    },
  },
}));

const ROOT_CLASSES = "flex h-full flex-col overflow-hidden";
const ICON_BUTTON_CLASSES = "grid size-11 cursor-pointer place-items-center bg-transparent text-grey-700 hover:bg-grey-200";
const PRIMARY_BUTTON_CLASSES = "ModerationPostSidebar-primaryButton";
const SECONDARY_LABEL_CLASSES = "ModerationPostSidebar-secondaryLabel";
const BUTTON_CLASSES = "ModerationPostSidebar-button flex min-w-auto items-center gap-1 px-3 py-1.5 text-[13px]";
const BUTTON_ICON_CLASSES = "ModerationPostSidebar-buttonIcon mr-1 w-3.5";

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
  const classes = useStyles(styles);

  const { markAsPersonal, markAsFrontpage, moveToDraft, flagUser, isUserAlreadyFlagged } =
    usePostReviewActions(post, currentUser, dispatch);

  if (!post) {
    return (
      <div className={ROOT_CLASSES}>
        <div className="p-10 text-center text-[14px] text-grey-600">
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
  const secondaryIcon = classNames(BUTTON_ICON_CLASSES, "ModerationPostSidebar-secondaryIcon");
  const isFrontpaged = !!post.frontpageDate;

  return (
    <div className={ROOT_CLASSES}>
      <ConcurrentModeratorChangeIndicator documentId={post._id} variant="banner" />
      <div className={classNames(
        "relative shrink-0 border-b border-grey-alpha/20 bg-paper p-4",
        fullscreen && classes.fullscreenToolbar,
      )}>
        {onToggleFullscreen && (
          <button type="button" title={toggleLabel} aria-label={toggleLabel} className="ModerationPostSidebar-fullscreenButton absolute top-0.5 right-3 grid size-11 cursor-pointer place-items-center bg-transparent text-grey-500 hover:bg-grey-200" onClick={onToggleFullscreen}>
            {fullscreen ? <ClearIcon /> : <FullscreenIcon />}
          </button>
        )}
        <div className={classNames("ModerationPostSidebar-tagsSection mb-3 min-h-16", !!onToggleFullscreen && "mr-10")}>
          <ModeratorCoreTagsChecklist compact={fullscreen} post={post} dispatch={dispatch} />
        </div>

        <div className="ModerationPostSidebar-reviewRow contents">
          {prediction && (
            <div
              className={classNames(
                "mb-3 inline-block rounded-[4px] px-2.5 py-1 text-[0.85em] font-medium",
                prediction.isFrontpage ? "ModerationPostSidebar-predictionFrontpage bg-primary-light text-primary-contrast-text" : "ModerationPostSidebar-predictionPersonal bg-grey-300 text-grey-800",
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
            className="ModerationPostSidebar-llmScoreBadge mb-3 inline-block rounded-[4px]! px-2.5 py-1 text-[0.85em]! font-medium"
          />

          <div className="ModerationPostSidebar-buttonRow flex flex-wrap gap-2">
            <Button
              onClick={markAsPersonal}
              className={classNames(
                BUTTON_CLASSES,
                PRIMARY_BUTTON_CLASSES,
                !isFrontpaged && "bg-grey-300 hover:bg-grey-400",
              )}
            >
              <PersonIcon className={BUTTON_ICON_CLASSES} />
              Personal
              <KeystrokeDisplay keystroke="P" withMargin />
            </Button>
            {post.submitToFrontpage && (
              <Button
                onClick={markAsFrontpage}
                className={classNames(
                  BUTTON_CLASSES,
                  PRIMARY_BUTTON_CLASSES,
                  isFrontpaged && "bg-grey-300 hover:bg-grey-400",
                )}
              >
                <HomeIcon className={BUTTON_ICON_CLASSES} />
                Frontpage
                <KeystrokeDisplay keystroke="F" withMargin />
              </Button>
            )}
            <Button onClick={moveToDraft} aria-label="Draft" title="Move to drafts" className={BUTTON_CLASSES}>
              <DraftIcon className={secondaryIcon} />
              <span className={SECONDARY_LABEL_CLASSES}>Draft</span>
              <KeystrokeDisplay keystroke="D" withMargin />
            </Button>
            <Button
              onClick={flagUser}
              aria-label="Flag User"
              title="Flag User"
              disabled={isUserAlreadyFlagged}
              className={BUTTON_CLASSES}
            >
              <VisibilityOutlinedIcon className={secondaryIcon} />
              <span className={SECONDARY_LABEL_CLASSES}>Flag User</span>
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
