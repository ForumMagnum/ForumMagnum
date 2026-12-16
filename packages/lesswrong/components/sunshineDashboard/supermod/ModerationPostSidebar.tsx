import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import ArrowBackIcon from '@/lib/vendor/@material-ui/icons/src/ArrowBack';
import ArrowForwardIcon from '@/lib/vendor/@material-ui/icons/src/ArrowForward';
import EditOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/EditOutlined';
import FullscreenIcon from '@/lib/vendor/@material-ui/icons/src/Fullscreen';
import PersonIcon from '@/lib/vendor/@material-ui/icons/src/Person';
import HomeIcon from '@/lib/vendor/@material-ui/icons/src/Home';
import CheckIcon from '@/lib/vendor/@material-ui/icons/src/Check';
import ClearIcon from '@/lib/vendor/@material-ui/icons/src/Clear';
import VisibilityOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/VisibilityOutlined';
import classNames from 'classnames';
import PostsPageWrapper from '@/components/posts/PostsPage/PostsPageWrapper';
import KeystrokeDisplay from './KeystrokeDisplay';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import type { InboxAction } from './inboxReducer';
import type { PostReviewActions } from './usePostReviewActions';
import ModeratorCoreTagsChecklist from './ModeratorCoreTagsChecklist';
import LLMScoreBadge from './LLMScoreBadge';

const styles = defineStyles('ModerationPostSidebar', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  toolbar: {
    position: 'relative',
    flexShrink: 0,
    padding: 16,
    borderBottom: theme.palette.border.normal,
    backgroundColor: theme.palette.background.paper,
  },
  iconButton: {
    width: 44,
    height: 44,
    display: 'grid',
    placeItems: 'center',
    background: 'transparent',
    cursor: 'pointer',
    color: theme.palette.grey[700],
    '&:hover': { backgroundColor: theme.palette.grey[200] },
  },
  fullscreenButton: {
    position: 'absolute',
    right: 12,
    top: 2,
    color: theme.palette.grey[500],
  },
  fullscreenToolbar: {
    containerType: 'inline-size',
    padding: 0,
    '& $fullscreenButton': { top: 0 },
    '& $tagsSection': {
      display: 'flex',
      alignItems: 'center',
      margin: '0 56px 0 6px',
      minHeight: 44,
      overflowX: 'auto',
    },
    '& $reviewRow': {
      marginLeft: 6,
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      whiteSpace: 'nowrap',
      overflowX: 'auto',
      '& > *': { flexShrink: 0 },
    },
    '& $buttonRow': { order: -1, flexWrap: 'nowrap', gap: 4 },
    '& $button': { padding: '5px 10px', minHeight: 36, gap: 2, fontSize: 12 },
    '& $primaryButton': { padding: '7px 15px', marginRight: 4 },
    '& $buttonIcon': { display: 'none' },
    '& $predictionFrontpage, & $predictionPersonal': { margin: 0, padding: '3px 5px', fontSize: 11 },
    '& $llmScoreBadge, & $buttonRow .KeystrokeDisplay-root': {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 15,
      height: 15,
      fontSize: 10,
      lineHeight: 1,
      padding: 0,
      margin: 0,
      borderRadius: 3,
    },
    '& $buttonRow .KeystrokeDisplay-root': { marginLeft: 3 },
    '& $tagsSection .KeystrokeDisplay-root': {
      minWidth: 0, marginLeft: 3, fontSize: 9, background: 'none', border: 'none', padding: 0, height: 'auto',
    },
    '@container (width < 610px)': {
      '& $reviewRow, & $buttonRow': { gap: 2 },
      '& $button': { padding: '4px 6px', minHeight: 40 },
      '& $primaryButton': { padding: '6px 10px' },
      '& .KeystrokeDisplay-root, & $buttonRow .KeystrokeDisplay-root': { display: 'none' },
      '& $tagsSection .TagsChecklist-tag, & $tagsSection .TagsChecklist-selectedTag': { padding: '8px 5px', fontSize: 12 },
    },
    '@container (width < 480px)': {
      '& $secondaryLabel': { display: 'none' },
      '& $secondaryIcon': { display: 'block', width: 18, margin: 0, color: theme.palette.grey[500] },
    },
    '@container (240px <= width < 450px)': {
      '& $tagsSection': { marginRight: 84 },
      '& $llmScoreBadge': { position: 'absolute', top: 15, right: 58 },
    },
    '@container (width < 400px)': {
      '& $button': { padding: '4px', fontSize: 11 },
      '& $primaryButton': { padding: '6px 9px' },
    },
    '@container (240px <= width < 395px)': {
      '& $tagsSection': { marginRight: 140 },
      '& $predictionFrontpage, & $predictionPersonal': { position: 'absolute', top: 12, right: 84 },
    },
    '@container (width < 345px)': {
      '& $primaryButton': { padding: '6px', marginRight: 2 },
      '& $buttonRow': { gap: 0 },
    },
  },
  primaryButton: {
    '&[data-review]': {
      backgroundColor: theme.palette.primary.light,
      color: theme.palette.primary.contrastText,
    },
  },
  saved: {
    position: 'absolute',
    inset: 0,
    display: 'grid',
    placeItems: 'center',
    borderRadius: 'inherit',
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
  },
  secondaryLabel: {},
  secondaryIcon: {},
  reviewRow: { display: 'contents' },
  remaining: {
    alignSelf: 'center',
    color: theme.palette.grey[500],
    fontSize: 11,
    fontVariantNumeric: 'tabular-nums',
    minWidth: '2ch',
    textAlign: 'center',
  },
  navigation: {
    display: 'flex',
    marginLeft: 'auto',
  },
  llmScoreBadge: {},
  badge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 4,
    fontSize: '0.85em',
    fontWeight: 500,
    marginBottom: 12,
  },
  predictionFrontpage: {
    backgroundColor: theme.palette.primary.light,
    color: theme.palette.primary.contrastText,
  },
  predictionPersonal: {
    backgroundColor: theme.palette.grey[300],
    color: theme.palette.grey[800],
  },
  predictionConfidence: {
    marginLeft: 4,
    opacity: 0.9,
  },
  tagsSection: {
    marginBottom: 12,
    minHeight: 64,
  },
  withFullscreenButton: {
    marginRight: 40,
  },
  buttonRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  button: {
    fontSize: 13,
    padding: '6px 12px',
    minWidth: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  buttonActive: {
    backgroundColor: theme.palette.grey[300],
    '&:hover': {
      backgroundColor: theme.palette.grey[400],
    },
  },
  buttonIcon: {
    width: 14,
    marginRight: 4,
  },
  fullscreenPost: {
    paddingInline: 16,
    backgroundColor: theme.palette.background.paper,
  },
  postWrapper: {
    flex: 1,
    overflow: 'auto',
    backgroundColor: theme.palette.background.pageActiveAreaBackground,
    paddingTop: 48
  },
  empty: {
    padding: 40,
    textAlign: 'center',
    color: theme.palette.grey[600],
    fontSize: 14,
  },
}));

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
  actions,
  dispatch,
}: {
  post: SunshinePostsList | null;
  fullscreen: boolean;
  postsRemaining: number;
  onNextPost: () => void;
  onPrevPost: () => void;
  onToggleFullscreen?: () => void;
  actions: PostReviewActions;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const classes = useStyles(styles);

  const { markAsPersonal, markAsFrontpage, moveToDraft, flagUser, isUserAlreadyFlagged, feedback } = actions;

  if (!post) {
    return (
      <div className={classes.root}>
        <div className={classes.empty}>
          Select a post to review
        </div>
      </div>
    );
  }

  const personalStatus = feedback?.choice === 'personal' ? feedback.status : undefined;
  const frontpageStatus = feedback?.choice === 'frontpage' ? feedback.status : undefined;
  const checkmark = <span className={classes.saved}><CheckIcon /></span>;
  const toggleLabel = fullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
  const prediction = post.frontpageClassification;
  const predictionName = prediction?.isFrontpage ? 'Frontpage' : 'Personal';
  const confidence = prediction && `${displayPredictionPercent(prediction)}%`;
  const DraftIcon = fullscreen ? EditOutlinedIcon : ClearIcon;
  const secondaryIcon = classNames(classes.buttonIcon, classes.secondaryIcon);
  const isFrontpaged = !!post.frontpageDate;

  return (
    <div className={classes.root}>
      <ConcurrentModeratorChangeIndicator documentId={post._id} variant="banner" />
      <div className={classNames(classes.toolbar, { [classes.fullscreenToolbar]: fullscreen })}>
        {onToggleFullscreen && (
          <button type="button" title={toggleLabel} aria-label={toggleLabel} className={classNames(classes.iconButton, classes.fullscreenButton)} onClick={onToggleFullscreen}>
            {fullscreen ? <ClearIcon /> : <FullscreenIcon />}
          </button>
        )}
        <div className={classNames(classes.tagsSection, { [classes.withFullscreenButton]: !!onToggleFullscreen })}>
          <ModeratorCoreTagsChecklist compact={fullscreen} post={post} dispatch={dispatch} />
        </div>

        <div className={classes.reviewRow}>
          {prediction && (
            <div
              className={classNames(classes.badge, prediction.isFrontpage ? classes.predictionFrontpage : classes.predictionPersonal)}
            >
              {fullscreen ? (
                <span title={predictionName}>{prediction.isFrontpage ? 'FP' : 'P'} {confidence}</span>
              ) : (
                <>
                  Predicted: {predictionName}
                  <span className={classes.predictionConfidence}>({confidence})</span>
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
            className={classNames(classes.badge, classes.llmScoreBadge)}
          />

          <div className={classes.buttonRow}>
            <Button
              onClick={markAsPersonal}
              aria-disabled={actions.reviewing}
              data-review={personalStatus}
              className={classNames(classes.button, classes.primaryButton, { [classes.buttonActive]: !isFrontpaged })}
            >
              <PersonIcon className={classes.buttonIcon} />
              Personal
              <KeystrokeDisplay keystroke="P" withMargin />
              {personalStatus === 'saved' && checkmark}
            </Button>
            {post.submitToFrontpage && (
              <Button
                onClick={markAsFrontpage}
                aria-disabled={actions.reviewing}
                data-review={frontpageStatus}
                className={classNames(classes.button, classes.primaryButton, { [classes.buttonActive]: isFrontpaged })}
              >
                <HomeIcon className={classes.buttonIcon} />
                Frontpage
                <KeystrokeDisplay keystroke="F" withMargin />
                {frontpageStatus === 'saved' && checkmark}
              </Button>
            )}
            <Button onClick={moveToDraft} disabled={actions.reviewing} aria-label="Draft" title="Move to drafts" className={classes.button}>
              <DraftIcon className={secondaryIcon} />
              <span className={classes.secondaryLabel}>Draft</span>
              <KeystrokeDisplay keystroke="D" withMargin />
            </Button>
            <Button
              onClick={flagUser}
              aria-label="Flag User"
              title="Flag User"
              disabled={isUserAlreadyFlagged}
              className={classes.button}
            >
              <VisibilityOutlinedIcon className={secondaryIcon} />
              <span className={classes.secondaryLabel}>Flag User</span>
              <KeystrokeDisplay keystroke="U" withMargin />
            </Button>
          </div>
          {fullscreen && (
            <div className={classes.navigation}>
              <button type="button" className={classes.iconButton} aria-label="Previous post" onClick={onPrevPost}>
                <ArrowBackIcon />
              </button>
              <span className={classes.remaining} aria-label={`${postsRemaining} posts remaining`}>{postsRemaining}</span>
              <button type="button" className={classes.iconButton} aria-label="Next post" onClick={onNextPost}>
                <ArrowForwardIcon />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className={classNames(classes.postWrapper, { [classes.fullscreenPost]: fullscreen })} key={post._id}>
        {/* Paging through posts to moderate them is not reading them: don't mark them read for the moderator. */}
        <PostsPageWrapper documentId={post._id} sequenceId={null} embedded recordView={false} />
      </div>
    </div>
  );
};

export default ModerationPostSidebar;
